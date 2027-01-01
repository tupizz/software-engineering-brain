# SAHP Capítulo 12: Sagas Transacionais

- **Livro:** Arquitetura de Software: As Partes Difíceis (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edição:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Páginas:** pp. 323–364 (PDF 341–382)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts/ch12-transactional-sagas
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 42/53 extracted

> **Resumo direto:** Todo fluxo distribuído ocupa um vértice do cubo 3D de acoplamento dinâmico (Comunicação × Consistência × Coordenação), formando oito padrões de Sagas Transacionais (Tabela 12-1) — da Epic Saga(sao) que imita o monólito à Anthology Saga(aec) de menor acoplamento, com Fairy Tale(seo) e Parallel(aeo) como escolhas equilibradas e Horror Story(aac) como antipadrão notório. Como compensações atômicas não têm isolamento, criam efeitos colaterais irreversíveis e podem falhar no meio ('Starbucks Não Usa Two-Phase Commit'), Máquinas de Estado explícitas (Tabela 12-10) e metadados @Saga no código (Exemplos 12-1..12-3) entregam resiliência muito superior.

## §12.1 · Os Oito Padrões de Sagas Transacionais (Matriz 3D e Avaliações Completas) (pp. 323–351)

> **Ideia simples:** O conceito de saga surgiu no artigo ACM de 1987 para limitar bloqueios de banco e foi popularizado em microsserviços por Chris Richardson como transações locais encadeadas com compensações — mas essa Epic Saga(sao) tradicional é apenas UMA de oito permutações possíveis entre Comunicação (Síncrona/Assíncrona) × Consistência (Atômica/Eventual) × Coordenação (Orquestrada/Coreografada). Com códigos alfabéticos de 3 letras (Tabela 12-1), diagramas isomórficos (Figura 12-1) e avaliações completas (Tabelas 12-2 a 12-9), arquitetos escolhem padrões equilibrados como Fairy Tale(seo) ou Parallel(aeo) em vez de cair na Horror Story(aac).

Saga de Abertura (Quinta, 31 de março, 16:55, p. 323) e Matriz (Tabela 12-1, Figura 12-1): Austen projeta sem querer um fluxo assíncrono + atômico + coreografado — que Logan identifica imediatamente como o antipadrão Horror Story(aac). Para evitar decoreba, cada padrão leva um código de 3 letras em ordem alfabética das dimensões (Comunicação, Consistência, Coordenação): (s/a)(a/e)(o/c), ilustrado por um cubo 3D + diagrama isomórfico (legenda na Figura 12-1).

Os Quatro Padrões Síncronos (pp. 325–339, Figuras 12-2 a 12-11, Tabelas 12-2 a 12-5):
1. Epic Saga(sao) (Síncrona, Atômica, Orquestrada — Tabela 12-2: Acoplamento Muito alto, Complexidade Baixa, Resp Baixa, Escala Muito baixa): Saga tradicional imitando monólito (origem 0,0,0). Mediador dispara compensações síncronas em falhas (Figs. 12-4 e 12-5).
2. Phone Tag Saga(sac) (Síncrona, Atômica, Coreografada — Tabela 12-3: Acoplamento Alto, Complexidade Alta, Resp Baixa, Escala Baixa): Batizada pelo Telefone sem Fio; remove o orquestrador ('singularidade de acoplamento' / coupling singularity) para que o primeiro serviço atue como front controller e os pares desfaçam em cadeia reversa. Só serve para fluxos simples e raros erros.
3. Fairy Tale Saga(seo) (Síncrona, Eventual, Orquestrada — Tabela 12-4: Acoplamento Alto, Complexidade Muito baixa, Resp Média, Escala Alta): Favorita de 'final feliz'! Larga atomicidade global (cada serviço tem sua fronteira local, Fig. 12-9) mantendo orquestração síncrona simples.
4. Time Travel Saga(sec) (Síncrona, Eventual, Coreografada — Tabela 12-5: Acoplamento Médio, Complexidade Baixa, Resp Média, Escala Alta): Chain of Responsibility / Pipes & Filters; ótima rampa síncrona antes da Anthology(aec) para ingestão/bulk.

Os Quatro Padrões Assíncronos (pp. 340–351, Figuras 12-12 a 12-19, Tabelas 12-6 a 12-9):
5. Fantasy Fiction Saga(aao) (Assíncrona, Atômica, Orquestrada — Tabela 12-6: Acoplamento Alto, Complexidade Alta, Resp Baixa, Escala Baixa): Tentativa equivocada de acelerar Epic(sao) mantendo atomicidade — transações simultâneas Alpha/Beta/Gamma geram deadlocks e race conditions. Prefira Parallel(aeo).
6. Horror Story(aac) (Assíncrona, Atômica, Coreografada — Tabela 12-7: Acoplamento Médio, Complexidade Muito alta, Resp Baixa, Escala Média): Pior complexidade de todos os 8! Junta atomicidade estrita com assincronia sem mediador. Prova que não se pode otimizar dimensões isoladamente. Prefira Anthology(aec).
7. Parallel Saga(aeo) (Assíncrona, Eventual, Orquestrada — Tabela 12-8: Acoplamento Baixo, Complexidade Baixa, Resp Alta, Escala Alta): Excelente equilíbrio para workflows complexos que exigem alta escala, trazendo como trade-off as dores de cabeça distribuídas assíncronas destacadas na p. 347: problemas de temporização e sincronização, race conditions, deadlocks e confiabilidade de filas.
8. Anthology Saga(aec) (Assíncrona, Eventual, Coreografada — Tabela 12-9: Acoplamento Muito baixo, Complexidade Alta, Resp Alta, Escala Muito alta): Exato oposto da Epic(sao) — menor acoplamento e maior escala (Pipes & Filters), mas proibitiva para coordenação de erros complexos.

### Princípio: Nunca Combine Atomicidade Distribuída Com Assincronia (Especialmente Coreografia)
- **Regra:** Avalie as três dimensões entrelaçadas juntas via Tabela 12-1: ao buscar mais escala a partir da Epic(sao), relaxe Consistência para Eventual (Fairy Tale(seo), Parallel(aeo) ou Anthology(aec)) em vez de manter Atômica em Fantasy Fiction(aao) ou Horror Story(aac).
- **Por que vale:** Adicionar assincronia e coreografia isoladamente aumenta vazão, mas combiná-las com rollback atômico global introduz corridas fora de ordem e deadlocks.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Cita o artigo ACM de 1987 sobre sagas e Microservices Patterns de Chris Richardson (p. 323), reproduz a Tabela 12-1 com códigos de 3 letras (p. 324) e define a legenda ISO na Figura 12-1 (p. 325).
- Percorre todos os 8 padrões com cubos 3D, diagramas isomórficos, análises de concorrência Alpha/Beta/Gamma e avaliações completas nas Tabelas 12-2 a 12-9 (pp. 325–351).

**Inferência:**
- Note uma lista prática clara nas 8 células: Fairy Tale(seo) e Parallel(aeo) cobrem a maioria dos workflows complexos, Time Travel(sec) e Anthology(aec) cobrem pipelines de alta vazão, e Fantasy Fiction(aao) / Horror Story(aac) são sinais de alerta.

*A matriz consolidada abaixo reproduz todas as avaliações exatas das Tabelas 12-2 a 12-9 (SAHP pp. 329–351).*

### Exemplo Prático (Criado): Matriz Consolidada das 8 Sagas (Tabelas 12-1 a 12-9)
- **Cenário:** Comparando todas as oito permutações dinâmicas em Acoplamento, Complexidade, Responsividade/Disponibilidade e Escala/Elasticidade.
- **Implementação:** Use esta tabela exata em revisões de trade-offs para fugir do padrão monolítico Epic(sao) e evitar Horror Story(aac).

```text
All 8 Transactional Saga Patterns (SAHP Tables 12-1 to 12-9, pp. 324–351):
  Pattern              | Code | Coupling  | Complexity | Resp/Avail | Scale/Elast | Sweet Spot / Warning
  ---------------------+------+-----------+------------+------------+-------------+--------------------------------------
  Epic Saga            | sao  | Very high | Low        | Low        | Very low    | Monolith habit; bottlenecks & undos
  Phone Tag Saga       | sac  | High      | High       | Low        | Low         | Simple atomic flows, rare errors
  Fairy Tale Saga      | seo  | High      | Very low   | Medium     | High        | Popular balanced orchestrated choice
  Time Travel Saga     | sec  | Medium    | Low        | Medium     | High        | Sync high-throughput Pipes & Filters
  Fantasy Fiction Saga | aao  | High      | High       | Low        | Low         | Anti-pattern trap -> use Parallel(aeo)
  Horror Story         | aac  | Medium    | Very high  | Low        | Medium      | Worst complexity -> use Anthology(aec)
  Parallel Saga        | aeo  | Low       | Low        | High       | High        | Top pick: complex + high scale
  Anthology Saga       | aec  | Very low  | High       | High       | Very high   | Max scale simple linear pipelines
```

- **Resultado:** Entrega uma bússola imediata de 8 linhas mostrando por que relaxar Atomicidade destrava escala sem cair na complexidade de Horror Story.

### Como Aplicar
1. Classifique as três coordenadas do fluxo (Comunicação, Consistência, Coordenação) usando a notação de 3 letras.
2. Se o design cair em Fantasy Fiction(aao) ou Horror Story(aac), pare e questione se atomicidade global é mesmo necessária — migre para Parallel(aeo) ou Anthology(aec).
3. Para fluxos complexos com tratamento central de erros, compare Fairy Tale(seo) (síncrona mais simples) vs. Parallel(aeo) (escala assíncrona maior).
4. Para pipelines lineares simples de alta vazão, compare Time Travel(sec) (síncrona) vs. Anthology(aec) (escala máxima).
- **Onde usar:** Projeto de qualquer fluxo transacional multi-serviço em microsserviços ou arquiteturas orientadas a eventos.
- **Quando NÃO usar:** Evite Epic(sao) quando stakeholders assumem atomicidade apenas por hábito monolítico; evite Fantasy Fiction(aao) e Horror Story(aac) salvo restrições extremas sem alternativa.
- **Verificação:** Todo arquiteto do time consegue nomear o código de 3 letras ((sao)..(aec)) de cada fluxo crítico e justificar seus trade-offs nas Tabelas 12-2..12-9?

### Trade-Offs e Erros Comuns
- **Fairy Tale Saga(seo) vs. Parallel Saga(aeo) vs. Anthology Saga(aec)?** Fairy Tale(seo) atinge complexidade Muito baixa com orquestração síncrona; Parallel(aeo) soma paralelismo assíncrono elevando Responsividade para Alta e reduzindo Acoplamento para Baixo mantendo orquestração; Anthology(aec) maximiza Escala/Elasticidade para Muito alta ao custo de Alta complexidade de coordenação.
- [Erro comum] Cair na Horror Story(aac) acoplando mensageria assíncrona e coreografia em um fluxo atômico para buscar desempenho.
- [Erro comum] Construir Fantasy Fiction(aao) sem modelar transações concorrentes sobrepostas (Alpha, Beta, Gamma).
- [Erro comum] Tratar um padrão nomeado como garantia de solução limpa ('padrão reconhece comunalidade, não solucionabilidade', p. 327).

### Links
- [extends] **arch-hard-parts/ch02-discerning-coupling**: Aprofunda a matriz introdutória Tabela 2-1 do Cap. 2 com diagramas isomórficos completos, modos de falha e avaliações das Tabelas 12-2..12-9.
- [connects] **arch-hard-parts/ch15-build-your-own-trade-off-analysis**: O Capítulo 15 reproduz as avaliações da Parallel Saga e consolida os 8 padrões em uma tabela comparativa lado a lado (Tabelas 15-1 e 15-2).

- **Termos de busca:** transactional sagas 1987 ACM Chris Richardson Epic sao Phone Tag sac Fairy Tale seo Time Travel sec Fantasy Fiction aao Horror Story aac Parallel aeo Anthology aec Tables 12-1 to 12-9

---

## §12.2–12.3 · Máquinas de Estado de Saga, Consistência Eventual e Gestão Programática com @Saga (pp. 351–358)

> **Ideia simples:** Em vez de forçar rollbacks síncronos frágeis quando um serviço secundário falha, gerencie o estado da saga explicitamente com uma Máquina de Estados Finitos (FSM): transite para um estado de erro como NO_SURVEY, responda OK ao usuário imediatamente e faça retentativas ou escalação em segundo plano (Tabela 12-11). E como transações distribuídas não vêm prontas de um framework, documente e governe cada saga no código com anotações @Saga (Java) / atributos [Saga] (C#) e uma CLI leve (sagatool.sh).

Gestão de Estado vs. Atualizações Compensatórias (pp. 351–352, Figura 12-20, Tabela 12-11): Na conclusão de ticket via Fairy Tale Saga(seo) (Figura 12-20), o Survey Service está fora no passo 6. Em vez de reverter o Ticket Service e dar erro ao especialista, o Ticket Orchestrator muda o estado para NO_SURVEY, devolve OK ao especialista (passo 7) e retenta assincronamente (ou escala a um supervisor se não resolver). Trade-offs (Tabela 12-11): Boa responsividade e menor impacto ao usuário vs. dados temporariamente dessincronizados e tempo até consistência eventual.

Máquinas de Estado de Saga (pp. 352–355, Figura 12-21, Tabela 12-10): Toda FSM de saga tem início (START) e fim (CLOSED), mapeando todos os 8 estados e 9 transições do ticket na Sysops Squad:
- START -> CREATED (valida plano e insere ticket; erros impedem início).
- CREATED -> ASSIGNED (aguarda especialista disponível).
- ASSIGNED -> ACCEPTED (roteia ao celular do especialista e aguarda aceite).
- ACCEPTED -> COMPLETED (reparo concluído) OU REASSIGN (especialista não consegue concluir).
- REASSIGN -> ASSIGNED (aguarda outro especialista).
- COMPLETED -> CLOSED (pesquisa enviada) OU NO_SURVEY (Survey indisponível).
- NO_SURVEY -> CLOSED (retenta enviar pesquisa até concluir).
Traduzir o diagrama na tabela de 3 colunas (Tabela 12-10) orienta diretamente a implementação no código.

Técnicas para Gerenciar Sagas no Código (pp. 356–358, Exemplos 12-1 a 12-3): Transações distribuídas não são instaláveis como gerenciadores ACID. Os autores recomendam anotações Java (@Saga, Exemplo 12-1) ou atributos C# ([Saga], Exemplo 12-2) com um enum central Transaction (NEW_TICKET, CANCEL_TICKET, NEW_CUSTOMER, UNSUBSCRIBE, NEW_SUPPORT_CONTRACT). Aplicados junto a @ServiceEntrypoint nas APIs (Exemplo 12-3: SurveyServiceAPI e TicketServiceAPI), alimentam uma CLI simples (`./sagatool.sh NEW_TICKET -services`) que lista em tempo real todos os serviços impactados e o escopo de testes!

### Princípio: Codifique Toda Saga Como Máquina de Estados Explícita e Metadados Descobríveis no Código
- **Regra:** Modele todos os estados felizes, de espera, retentativa e erro em uma tabela de transições FSM (Tabela 12-10) e marque cada entrypoint participante com @Saga / [Saga] lido por uma ferramenta CLI.
- **Por que vale:** Estados FSM explícitos eliminam limbos de erro enquanto anotações no código mantêm mapas de impacto de sagas sempre sincronizados com a realidade, ao contrário de wikis desatualizadas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Ilustra recuperação eventual NO_SURVEY na Figura 12-20 e FSM completa (8 estados, 9 transições) na Figura 12-21 e Tabela 12-10, mais Tabela 12-11 (pp. 351–356).
- Fornece código literal Java @Saga (Exemplo 12-1), C# [Saga] (Exemplo 12-2), uso com @ServiceEntrypoint (Exemplo 12-3) e saída da CLI `./sagatool.sh NEW_TICKET -services` (pp. 356–358).

**Inferência:**
- Note um pequeno erro de digitação na 1ª edição impressa do Exemplo 12-3 (p. 357): `@Saga({Transaction.NEW_TICKET,) Transaction.CANCEL_TICKET})` tem um parêntese extra após a vírgula; o Java válido é `@Saga({Transaction.NEW_TICKET, Transaction.CANCEL_TICKET})`.

*O blueprint abaixo reproduz fielmente os Exemplos 12-1, 12-2, 12-3 e a consulta CLI sagatool.sh de SAHP pp. 356–358.*

### Exemplo Prático (Criado): Exemplos 12-1, 12-2 e 12-3: Anotações @Saga (Java/C#) e CLI sagatool.sh
- **Cenário:** Rastrear diretamente no código-fonte quais serviços distribuídos participam das sagas NEW_TICKET e CANCEL_TICKET.
- **Implementação:** Defina anotações @Saga (Java) ou [Saga] (C#) com enum Transaction compartilhado, anote classes @ServiceEntrypoint e varra repositórios via CLI.

```text
// Example 12-1 (Java, p. 356):
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
public @interface Saga {
  public Transaction[] value();
  public enum Transaction {
    NEW_TICKET, CANCEL_TICKET, NEW_CUSTOMER, UNSUBSCRIBE, NEW_SUPPORT_CONTRACT
  }
}

// Example 12-2 (C#, p. 357):
[AttributeUsage(AttributeTargets.Class)]
class Saga : System.Attribute {
  public Transaction[] transaction;
  public enum Transaction {
    NEW_TICKET, CANCEL_TICKET, NEW_CUSTOMER, UNSUBSCRIBE, NEW_SUPPORT_CONTRACT
  };
}

// Example 12-3 (Java usage, p. 357):
@ServiceEntrypoint
@Saga(Transaction.NEW_TICKET)
public class SurveyServiceAPI { ... }

@ServiceEntrypoint
@Saga({Transaction.NEW_TICKET, Transaction.CANCEL_TICKET})
public class TicketServiceAPI { ... }

# Real-time CLI discovery (p. 358):
$ ./sagatool.sh NEW_TICKET -services
-> Ticket Service
-> Assignment Service
-> Routing Service
-> Survey Service
```

- **Resultado:** Dá a desenvolvedores, arquitetos e analistas visibilidade instantânea de impacto e escopo de testes para cada saga distribuída.

### Como Aplicar
1. Desenhe o diagrama completo de estados da saga (início, feliz, espera, retentativa, erro, fim) e sua tabela de transições de 3 colunas (Tabela 12-10).
2. Separe falhas downstream não críticas (como envio de pesquisa) em estados recuperáveis de consistência eventual (NO_SURVEY) com retentativa assíncrona + escalação humana.
3. Adicione anotações @Saga / [Saga] junto a @ServiceEntrypoint (Capítulo 8) e crie um scanner CLI para consultar participantes antes de alterar contratos.
- **Onde usar:** Toda arquitetura distribuída que gerencia workflows multi-serviço em repositórios independentes.
- **Quando NÃO usar:** Não deixe transições de saga escondidas em flags if/else espalhadas sem máquina de estados.
- **Verificação:** Um desenvolvedor consegue rodar um comando CLI para listar todos os serviços de uma saga e confirmar que todo estado de erro tem retentativa + fallback humano?

### Trade-Offs e Erros Comuns
- **Gestão de Estado + Consistência Eventual (Tabela 12-11) vs. Compensações Atômicas (Tabela 12-12)?** Gestão de estado entrega boa responsividade e protege o usuário de falhas downstream aceitando dessincronização temporária; compensações atômicas buscam restaurar o estado anterior e permitir reinícios ao alto custo de falta de isolamento, efeitos colaterais irreversíveis, falhas na compensação e espera lenta.
- [Erro comum] Achar que transações distribuídas podem ser 'instaladas' por um framework pronto como um gerenciador ACID monolítico.
- [Erro comum] Confiar em páginas manuais de wiki em vez de metadados @Saga no código para rastrear participantes de sagas.

### Links
- [connects] **arch-hard-parts/ch08-reuse-patterns**: Constrói diretamente sobre a anotação marcadora replicada @ServiceEntrypoint do Cap. 8 (Exemplos 8-1 e 8-2) combinando-a com @Saga para descoberta em tempo real.
- [extends] **arch-hard-parts/ch09-data-ownership-and-distributed-transactions**: Formaliza a discussão de consistência eventual BASE do Cap. 9 em máquinas de estado finitos e governança programática de sagas.

- **Termos de busca:** saga state machine finite state machine NO_SURVEY START CREATED ASSIGNED ACCEPTED REASSIGN COMPLETED CLOSED Table 12-10 Table 12-11 @Saga annotation Example 12-1 12-2 12-3 sagatool.sh

---

## §12.4 · Saga Sysops Squad: Efeitos Colaterais, Falhas de Compensação e 'Starbucks Não Usa Two-Phase Commit' (pp. 358–364)

> **Ideia simples:** Percorrer a conclusão de ticket em 9 passos na Sysops Squad como uma Epic Saga(sao) expõe quatro rachaduras letais em compensações atômicas: (1) acoplamento semântico do especialista a falhas do Survey, (2) falta de isolamento causando efeitos colaterais irreversíveis (Analytics já processou o ticket — 'tartarugas até o fim'), (3) falhas na própria compensação (deixando o ticket preso em 'complete') e (4) o dilema de bloquear ou não participantes. Como observou Gregor Hohpe em 'Starbucks Does Not Use Two-Phase Commit', o mundo real funciona com consistência eventual e gestão de estado (Fairy Tale(seo) ou Parallel(aeo)).

Saga Sysops Squad (Terça, 5 de abril, 09:44, pp. 358–364): Logan guia Addison e Austen pelos 9 passos de concluir um ticket como Epic Saga(sao) (Figura 12-22): (1) Especialista marca concluído -> Ticket Orchestrator; (2–3) Ticket Service grava 'complete' no banco; (4–5) envia métricas assíncronas ao Analytics Service; (6–8) Orquestrador chama Survey Service sincronamente -> grava e envia e-mail; (9) Orquestrador responde OK ao especialista.

Quatro Falhas Fatais Quando Survey Cai (Figuras 12-23 e 12-24, Tabela 12-12):
1. Acoplamento Semântico Desnecessário do Usuário (p. 360): Devolver ERRO ao técnico porque o serviço de pesquisa caiu apenas imita uma fronteira transacional arbitrária do monólito.
2. Falta de Isolamento e Efeitos Colaterais Irreversíveis (Figura 12-23, pp. 360–361): Quando os passos 7/8 revertem Ticket para 'in-progress', o Analytics Service (passo 5) JÁ processou as métricas! Tentar reverter ações downstream em cadeia vira 'tartarugas até o fim'.
3. Falha na Própria Compensação (Figura 12-24, pp. 361–362): Se o undo no passo 8 falhar no Ticket Service, o ticket continua 'complete' e o orquestrador não sabe ('?') o que responder (tentar novamente gera 'Ticket já concluído'!).
4. Baixa Responsividade e Dilema de Locking (pp. 362–363): O usuário espera todo o undo terminar antes de ver erro; travar serviços durante a saga garante isolamento mas destrói escala, enquanto não travar expõe estado intermediário a chamadas concorrentes.

Conclusão Filosófica — 'Starbucks Does Not Use Two-Phase Commit' de Gregor Hohpe (pp. 363–364): Transações forçam participantes a congelar o mundo e sincronizar — usadas em excesso em monólitos só porque bancos relacionais as baratearam. Para a Sysops Squad, Logan recomenda Fairy Tale Saga(seo) ou Parallel Saga(aeo) com consistência eventual e gestão de estado (Tabela 12-11) em vez de Epic Saga(sao) (Tabela 12-12).

### Princípio: Prefira Gestão de Estado com Consistência Eventual a Compensações Distribuídas Atômicas
- **Regra:** Questione toda fronteira transacional herdada do monólito: sempre que o trabalho downstream (como pesquisas) não estiver semanticamente acoplado à ação do usuário, use gestão de estado Fairy Tale(seo) ou Parallel(aeo) em vez de rollbacks compensatórios Epic(sao).
- **Por que vale:** Compensações não recriam isolamento ACID, disparam efeitos colaterais em cascata e podem falhar no meio — tornando máquinas de estado com consistência eventual muito mais resilientes e responsivas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Percorre os 9 passos da Epic Saga (Fig. 12-22), efeito colateral no Analytics (Fig. 12-23), dilema de falha na compensação (Fig. 12-24), Tabela 12-12, trade-off de locking e o ensaio 'Starbucks Does Not Use Two-Phase Commit' de Gregor Hohpe recomendando Fairy Tale(seo) ou Parallel(aeo) (pp. 358–364).

**Inferência:**
- A observação de Logan ('Se desenvolvedores estão confusos, pode haver um bom motivo', p. 362) é uma heurística valiosa: confusão sobre respostas de erro geralmente denuncia fronteira transacional errada.

*A auditoria de falhas abaixo mapeia diretamente as Figuras 12-22 a 12-24 e a Tabela 12-12 de SAHP (pp. 359–364).*

### Exemplo Prático (Criado): Diagnóstico de Conclusão de Ticket: Falhas da Epic(sao) vs. Solução Fairy Tale/Parallel
- **Cenário:** Survey Service está indisponível quando o técnico da Sysops Squad clica em 'Concluir' no celular.
- **Implementação:** Rastreie os quatro pontos de falha da Epic(sao) (Tabela 12-12) e substitua por gestão de estado Fairy Tale(seo) / Parallel(aeo) (NO_SURVEY).

```text
Sysops Squad Ticket Completion Audit (SAHP Figs. 12-22..12-24, Table 12-12):
  Failure Mode             | What Happens in Epic Saga(sao)             | Fix in Fairy Tale(seo) / Parallel(aeo)
  -------------------------+--------------------------------------------+---------------------------------------
  1. Semantic coupling     | Expert gets ERROR over missing survey      | Expert gets OK (step 7, Fig 12-20)
  2. No isolation          | Analytics(5) already processed metrics!    | No rollback needed; ticket stays done
  3. Compensation fails    | Step 8 undo fails -> '?' stuck 'complete'  | State = NO_SURVEY -> async retry/ops
  4. Responsiveness & lock | User waits for full undo; lock kills scale | Fast response; zero distributed locks
```

- **Resultado:** Demonstra concretamente por que 'Starbucks Does Not Use Two-Phase Commit' aplica-se diretamente a workflows reais de microsserviços.

### Como Aplicar
1. Audite toda transação distribuída atômica proposta procurando efeitos colaterais assíncronos (analytics, e-mails, webhooks) impossíveis de desfazer.
2. Pergunte: 'O usuário final realmente deve falhar sua tarefa se este passo downstream estiver fora do ar?' — se não, desacople via estado FSM eventual.
3. Nunca projete transações compensatórias sem modelar explicitamente o que acontece quando a própria compensação falhar.
- **Onde usar:** Revisões de arquitetura questionando fronteiras transacionais legadas do monólito durante o design de microsserviços.
- **Quando NÃO usar:** Só use compensações atômicas quando invariantes de negócio/regulação exigirem rollback total E todos os efeitos colaterais puderem ser adiados ou revertidos.
- **Verificação:** Você testou tanto (a) efeitos colaterais downstream durante rollback quanto (b) falha da própria atualização compensatória?

### Trade-Offs e Erros Comuns
- **Bloquear Serviços Participantes na Saga vs. Estado Eventual Sem Lock?** Bloquear serviços participantes durante uma saga garante validade transacional estrita ao custo de destruir vazão e escala; consistência eventual sem lock preserva escala e responsividade exigindo tratamento explícito de concorrência por estado.
- [Erro comum] Copiar cegamente uma fronteira transacional monolítica para uma Epic Saga(sao) entre microsserviços.
- [Erro comum] Assumir que compensações não falham ou ignorar efeitos colaterais assíncronos emitidos antes do rollback.

### Links
- [extends] **arch-hard-parts/ch09-data-ownership-and-distributed-transactions**: Completa a história aberta na falha orquestrada do Cap. 9 (Figura 9-19) com mecânica concreta de efeitos colaterais e falhas de compensação.
- [connects] **arch-hard-parts/ch13-contracts**: Com workflows (Cap. 11) e sagas (Cap. 12) definidos, o Capítulo 13 aborda os Contratos que regem a comunicação em cada aresta da saga.

- **Termos de busca:** Sysops Squad Epic Saga compensating updates side effects Analytics Service turtles all the way down compensation failure lock Table 12-12 Gregor Hohpe Starbucks Does Not Use Two-Phase Commit

---

## Todas as 24 Figuras Inspecionadas (Redesenhos Originais)

### Figure 12-1 (p. 325, PDF 343) — Legenda dos Diagramas Isomórficos de Interação
- **O que mostra:** Define as 9 primitivas visuais usadas nos 8 padrões de saga: fronteira transacional, serviço de domínio, mediador, erro X vermelho, chamadas síncronas/assíncronas e compensações.
- **Como ler:** Use esta legenda para distinguir sagas atômicas (caixa única) de sagas eventuais (caixa por serviço) e setas síncronas (sólidas) de assíncronas (tracejadas).
- **Insight:** Notação isomórfica padronizada torna evidentes de imediato as diferenças de acoplamento estrutural entre as 8 permutações de saga.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-1.svg

```text
[Dashed Box=Tx Boundary] [Domain Svc] [Mediator Svc] [X=Error] [dotted=Async] [solid=Sync] [red=Compensation]
```

### Figure 12-2 (p. 326, PDF 344) — Epic Saga(sao) — Coordenadas de Acoplamento Dinâmico
- **O que mostra:** Posiciona a esfera laranja no vértice (Síncrona, Atômica, Orquestrada) mais próximo de um monólito tradicional.
- **Como ler:** Veja os três controles nos polos esquerdos mais rígidos: Sync, Atomic, Orchestrated.
- **Insight:** O mais acoplado dos 8 padrões (Tabela 12-2: Acoplamento Muito alto, Escala Muito baixa), popular apenas por hábito monolítico.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-2.svg

```text
Cube vertex: (Sync, Atomic, Orchestrated)
```

### Figure 12-3 (p. 326, PDF 344) — Epic Saga(sao) — Diagrama Isomórfico
- **O que mostra:** Mediador em uma fronteira transacional única chamando três serviços sincronamente; um erro dispara rollback.
- **Como ler:** Note o único retângulo tracejado externo englobando o mediador e os três serviços.
- **Insight:** Ou todas as três chamadas têm sucesso ou nenhuma — imitando ACID monolítico a alto custo operacional.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-3.svg

```text
[Tx: Mediator <--> {Svc1, Svc2(X), Svc3}]
```

### Figure 12-4 (p. 327, PDF 345) — Epic Saga(sao) Orquestrada Bem-Sucedida
- **O que mostra:** Caminho feliz de transação compensatória orquestrada com todos os três serviços concluindo sem erro.
- **Como ler:** Siga as setas verdes bidirecionais síncronas do mediador para os três serviços dentro da fronteira única.
- **Insight:** Caminhos felizes escondem a complexidade brutal das compensações.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-4.svg

```text
[Tx: Mediator <==OK==> {Svc1, Svc2, Svc3}]
```

### Figure 12-5 (p. 328, PDF 346) — Falha na Epic Saga(sao) e Requisições Compensatórias
- **O que mostra:** Terceiro serviço falha (X vermelho), forçando o mediador a enviar requisições compensatórias síncronas vermelhas aos dois primeiros.
- **Como ler:** Siga o X vermelho no ramo inferior disparando setas sólidas vermelhas de desfazimento aos serviços superior e direito.
- **Insight:** Atualizações compensatórias adicionam complexidade de undo, sofrem falta de isolamento (efeitos colaterais) e podem falhar.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-5.svg

```text
Svc3(Error X) -> Mediator --sync undo--> Svc1 & Svc2
```

### Figure 12-6 (p. 330, PDF 348) — Phone Tag Saga(sac) — Coordenadas de Acoplamento
- **O que mostra:** Muda Coordenação para Coreografia mantendo Comunicação=Síncrona e Consistência=Atômica.
- **Como ler:** Veja o controle Coordenação à direita enquanto Sync e Atomic ficam à esquerda.
- **Insight:** Batizada pelo jogo Telefone sem Fio; elimina gargalo do mediador mas transfere complexidade de workflow a cada serviço.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-6.svg

```text
Cube vertex: (Sync, Atomic, Choreographed)
```

### Figure 12-7 (p. 331, PDF 349) — Phone Tag Saga(sac) — Diagrama Isomórfico
- **O que mostra:** Fronteira atômica única sem mediador: serviços encadeiam sincronamente e desfazem via chamadas compensatórias vermelhas para trás.
- **Como ler:** Siga as chamadas azuis adiante e as setas vermelhas de compensação voltando do serviço com X vermelho.
- **Insight:** Serve apenas para fluxos simples com raros erros — senão o Front Controller fica tão complexo quanto um mediador.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-7.svg

```text
[Tx: Svc1 -> Svc2 -> Svc3(X) --undo--> Svc2 & Svc1]
```

### Figure 12-8 (p. 334, PDF 352) — Fairy Tale Saga(seo) — Coordenadas de Acoplamento
- **O que mostra:** Relaxa Consistência de Atômica para Eventual mantendo Comunicação=Síncrona e Coordenação=Orquestrada.
- **Como ler:** Note o controle Consistência deslocado à direita para Eventual.
- **Insight:** Um equilíbrio de 'final feliz' (Tabela 12-4: Complexidade Muito baixa, Escala Alta): remove atomicidade distribuída mantendo orquestração síncrona simples.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-8.svg

```text
Cube vertex: (Sync, Eventual, Orchestrated)
```

### Figure 12-9 (p. 335, PDF 353) — Fairy Tale Saga(seo) — Interação Isomórfica
- **O que mostra:** Cada serviço possui SUA PRÓPRIA fronteira transacional tracejada; mediador coordena chamadas síncronas e compensações eventuais fora de transação global.
- **Como ler:** Compare com a Fig. 12-5: três caixas tracejadas individuais substituem o único retângulo transacional externo.
- **Insight:** Abrir mão de transações holísticas libera escalabilidade independente e reduz drasticamente a complexidade de design.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-9.svg

```text
Mediator <--> [Tx: Svc1], [Tx: Svc2], [Tx: Svc3] (separate local ACID boundaries)
```

### Figure 12-10 (p. 337, PDF 355) — Time Travel Saga(sec) — Coordenadas de Acoplamento
- **O que mostra:** Combina comunicação Síncrona com dois polos de desacoplamento: consistência Eventual e Coreografia.
- **Como ler:** Veja Consistência=Eventual e Coordenação=Coreografia à direita com Comunicação em Sync.
- **Insight:** Funciona como rampa de acesso síncrona mais simples para Anthology Saga(aec) em pipelines unidirecionais (Pipes & Filters).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-10.svg

```text
Cube vertex: (Sync, Eventual, Choreographed)
```

### Figure 12-11 (p. 337, PDF 355) — Time Travel Saga(sec) — Interação Isomórfica
- **O que mostra:** Três serviços com transações locais independentes encadeados sincronamente sem orquestrador.
- **Como ler:** Siga setas sólidas unidirecionais atravessando três caixas transacionais separadas.
- **Insight:** O estado converge gradualmente no tempo ('Time Travel'); excelente para ingestão/bulk, difícil para erros complexos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-11.svg

```text
[Tx: Svc1] --sync--> [Tx: Svc2] --sync--> [Tx: Svc3]
```

### Figure 12-12 (p. 340, PDF 358) — Fantasy Fiction Saga(aao) — Coordenadas de Acoplamento
- **O que mostra:** Combina comunicação Assíncrona com consistência Atômica e coordenação Orquestrada.
- **Como ler:** Note Comunicação no polo Async enquanto Atomic e Orchestrated ficam à esquerda.
- **Insight:** Geralmente tentativa equivocada de acelerar Epic Saga(sao) sem largar atomicidade — Parallel Saga(aeo) quase sempre é superior.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-12.svg

```text
Cube vertex: (Async, Atomic, Orchestrated)
```

### Figure 12-13 (p. 341, PDF 359) — Fantasy Fiction Saga(aao) — Interação Isomórfica
- **O que mostra:** Fronteira atômica única com chamadas assíncronas pontilhadas e compensações assíncronas — expondo condições de corrida entre transações concorrentes Alpha/Beta/Gamma.
- **Como ler:** Note setas assíncronas tracejadas presas dentro de uma única fronteira transacional atômica.
- **Insight:** Assincronia quebra premissas de ordem serial, gerando deadlocks, race conditions e rastreamento penoso de transações pendentes no mediador.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-13.svg

```text
[Tx: Mediator --async--> {Svc1, Svc2, Svc3(X)} + async red compensations]
```

### Figure 12-14 (p. 343, PDF 361) — Horror Story(aac) — Coordenadas de Acoplamento
- **O que mostra:** Combina consistência Atômica com os dois polos mais soltos: comunicação Assíncrona e Coreografia.
- **Como ler:** Observe Async + Coreografia combinados de forma conflituosa com consistência Atômica.
- **Insight:** O antipadrão clássico em que Austen caiu (p. 323): Complexidade = Muito alta (pior de todos os 8); troque por Anthology Saga(aec).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-14.svg

```text
Cube vertex: (Async, Atomic, Choreographed)
```

### Figure 12-15 (p. 344, PDF 362) — Horror Story(aac) — Interação Isomórfica
- **O que mostra:** Fronteira atômica única SEM mediador, chamadas assíncronas pontilhadas e compensações assíncronas fora de ordem entre pares.
- **Como ler:** Siga chamadas pontilhadas azuis adiante e compensações pontilhadas vermelhas voltando sem mediador em caixa atômica única.
- **Insight:** Ilustra dimensões entrelaçadas: adicionar async + coreografia a uma Epic Saga isoladamente destrói a simplicidade.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-15.svg

```text
[Tx: Svc1 --async--> Svc2 --async--> Svc3(X) --async undo--> Svc2 --async undo--> Svc1]
```

### Figure 12-16 (p. 346, PDF 364) — Parallel Saga(aeo) — Coordenadas de Acoplamento
- **O que mostra:** Combina comunicação Assíncrona e consistência Eventual com coordenação Orquestrada.
- **Como ler:** Veja Comunicação=Async e Consistência=Eventual à direita com Coordenação em Orquestrada.
- **Insight:** Ponto ideal para fluxos complexos de alta escala (Tabela 12-8: Acoplamento Baixo, Complexidade Baixa, Responsividade Alta, Escala Alta).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-16.svg

```text
Cube vertex: (Async, Eventual, Orchestrated)
```

### Figure 12-17 (p. 347, PDF 365) — Parallel Saga(aeo) — Interação Isomórfica
- **O que mostra:** Mediador dispara mensagens assíncronas paralelas para três serviços de domínio com transações independentes.
- **Como ler:** Note as setas assíncronas pontilhadas verdes saindo do mediador para três fronteiras transacionais separadas.
- **Insight:** Cada serviço escala independentemente conforme sua demanda enquanto o mediador centraliza retentativas e remediações assíncronas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-17.svg

```text
Mediator --async parallel--> [Tx: Svc1], [Tx: Svc2], [Tx: Svc3]
```

### Figure 12-18 (p. 349, PDF 367) — Anthology Saga(aec) — Coordenadas de Acoplamento
- **O que mostra:** Extremo exatamente oposto da Epic Saga(sao): comunicação Assíncrona, consistência Eventual e Coreografia.
- **Como ler:** Todos os três controles estão nos polos direitos mais soltos.
- **Insight:** Menor acoplamento e maior escala/elasticidade (Tabela 12-9: Acoplamento Muito baixo, Escala Muito alta) — ideal para pipelines simples de alta vazão, proibitivo para erros complexos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-18.svg

```text
Cube vertex: (Async, Eventual, Choreographed)
```

### Figure 12-19 (p. 350, PDF 368) — Anthology Saga(aec) — Interação Isomórfica
- **O que mostra:** Três serviços com transações locais independentes trocando mensagens assíncronas sem mediador.
- **Como ler:** Siga setas assíncronas pontilhadas atravessando três caixas de serviço separadas sem orquestrador.
- **Insight:** Remove todos os gargalos (ideal para Pipes & Filters); pode usar Stamp Coupling (Cap. 13) para propagar contexto.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-19.svg

```text
[Tx: Svc1] --async--> [Tx: Svc2] --async--> [Tx: Svc3]
```

### Figure 12-20 (p. 352, PDF 370) — Fairy Tale Saga(seo): Gestão de Estado (NO_SURVEY)
- **O que mostra:** Quando Survey Service falha no passo 6, o Ticket Orchestrator muda o estado para NO_SURVEY (tentar depois) e retorna OK (passo 7) ao especialista enquanto tenta novamente em background.
- **Como ler:** Siga passos 1–7: Especialista recebe OK imediato apesar do X vermelho no Survey Service.
- **Insight:** Gestão de estado + consistência eventual desacopla a responsividade do usuário final de indisponibilidades downstream não críticas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-20.svg

```text
1.Complete -> 2/3.Ticket OK -> 4/5.Analytics -> 6.Survey(X) -> State=NO_SURVEY -> 7.OK to Expert
```

### Figure 12-21 (p. 353, PDF 371) — Máquina de Estados da Saga de Novo Ticket
- **O que mostra:** Máquina de estados finitos completa com 8 estados (START, CREATED, ASSIGNED, ACCEPTED, REASSIGN, COMPLETED, NO_SURVEY, CLOSED) e todas as 9 transições rotuladas da Tabela 12-10.
- **Como ler:** Siga o caminho feliz vertical de START a CLOSED, mais o loop âmbar REASSIGN e o desvio vermelho/verde NO_SURVEY à esquerda.
- **Insight:** Uma máquina de estados torna cada caminho válido e estado de erro explícito, auditável e diretamente traduzível na Tabela 12-10.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-21.svg

```text
START->CREATED->ASSIGNED<->REASSIGN<-ACCEPTED->COMPLETED->(CLOSED | NO_SURVEY->CLOSED)
```

### Figure 12-22 (p. 359, PDF 377) — Epic Saga(sao) Sysops Squad: Conclusão Atômica Síncrona
- **O que mostra:** Ilustra todos os 9 passos numerados de concluir um ticket sincronamente entre Ticket Orchestrator, Ticket Service, fila/Analytics Service e Survey Service.
- **Como ler:** Siga os círculos numerados 1 a 9 do celular do Especialista até Ticket (2–3), Analytics assíncrono (4–5), Survey (6–8) e OK final (9).
- **Insight:** Força o Especialista a esperar sincronamente até o e-mail da pesquisa ser enviado antes de atender o próximo ticket.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-22.svg

```text
1.Complete->2/3.Ticket->4/5.Analytics->6/7/8.Survey->9.OK
```

### Figure 12-23 (p. 361, PDF 379) — Compensação na Epic Saga(sao) e Efeito Colateral em Analytics
- **O que mostra:** Survey Service falha no passo 6 -> compensação 7/8 reverte Ticket para 'in-progress' e devolve ERROR (9) -> MAS o Analytics Service (5) já processou os dados!
- **Como ler:** Veja o '!' vermelho ao lado do Analytics Service destacando o efeito colateral irreversível causado pela falta de isolamento distribuído.
- **Insight:** Transações distribuídas não têm isolamento — compensações deixam efeitos colaterais downstream e acoplam usuários a falhas alheias.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-23.svg

```text
Survey(X) -> 7/8.Revert Ticket + 9.ERROR -> BUT Analytics(5!) already processed stale completion!
```

### Figure 12-24 (p. 362, PDF 380) — Epic Saga(sao): Dilema da Falha na Compensação
- **O que mostra:** A atualização compensatória do passo 7 falha no Ticket Service no passo 8 ('!'), deixando o ticket como 'complete' e o Orquestrador sem saber ('?') o que responder no passo 9.
- **Como ler:** Siga o '!' vermelho no passo 8 e o '?' vermelho no passo 9 voltando ao celular do Especialista.
- **Insight:** Nunca assuma que compensações sempre funcionam — Fairy Tale(seo) ou Parallel(aeo) com gestão de estado evitam expor falhas de compensação ao usuário.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-24.svg

```text
Survey(X) -> 7.Compensate -> 8.Ticket Error(!) -> 9.'?' to Expert (Ticket stuck 'complete')
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] Temporal Server v1.33.0 (Dez 2026): Execução Durável com Event Sourcing Elimina Tabelas Manuais de Estado de Saga e Código de Retentativa (2026-12-17)
- **Fonte primária:** https://github.com/temporalio/temporal/releases/tag/v1.33.0 (Temporal Technologies & Temporal Open-Source Maintainers · Temporal Official GitHub Release v1.33.0)
- **O que mudou:** Ao final de 2026 (Temporal Server v1.33.0), motores de execução durável tornaram-se o runtime padrão para sagas orquestradas. Em vez de codificar manualmente tabelas de estado de mediador, timers, DLQs e coordenadores de compensação (como nos padrões Epic/Fairy Tale/Parallel Saga e na FSM da Tabela 12-10 do Cap. 12), o Temporal persiste cada passo em um histórico de eventos, sobrevivendo a quedas de processo com replay determinístico, retentativas controladas e execução garantida de compensações.
- **Relação com o Cap. 5:** Atualiza os Capítulos 11 e 12: confirma a tese central dos autores de que gestão explícita de estado supera compensações frágeis ad hoc, reduzindo drasticamente a complexidade de implementação de orquestradores Parallel Saga(aeo) e Fairy Tale Saga(seo) via execução durável.
- **Ação prática:** Antes de construir manualmente um banco de estado de orquestrador, daemons de retentativa e máquina de estados para workflows distribuídos complexos, avalie uma plataforma de execução durável como Temporal — mantendo compensações idempotentes e explícitas.
