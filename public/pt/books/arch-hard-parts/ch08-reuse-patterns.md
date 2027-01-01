# SAHP Capítulo 8: Padrões de Reuso

- **Livro:** Arquitetura de Software: As Partes Difíceis (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edição:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Páginas:** pp. 219–248 (PDF 237–266)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts/ch08-reuse-patterns
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 32/47 extracted

> **Resumo direto:** Reuso de código em arquiteturas distribuídas exige escolhas deliberadas de trade-off entre quatro padrões — Replicação de Código (apenas marcadores estáticos sem lógica), Biblioteca Compartilhada (particionada funcionalmente, sempre versionada, nunca LATEST, ideal para código homogêneo estável/moderado), Serviço Compartilhado (reuso em runtime por composição para poliglotismo ou alta volatilidade, trocando latência/escala/SPOF/risco em runtime) e Sidecars + Service Mesh (APENAS acoplamento operacional ortogonal, nunca entidades de domínio). Em última análise, reuso nasce da abstração mas é operacionalizado pela BAIXA TAXA DE MUDANÇA.

## §8.1 · Replicação de Código e Bibliotecas Compartilhadas: Granularidade, Versionamento e a Nona Falácia (pp. 219–227)

> **Ideia simples:** Em sistemas distribuídos, reuso deixou de ser um import gratuito (Figura 8-1). Replicação de Código serve APENAS para marcadores estáticos minúsculos (como @ServiceEntrypoint nos Ex. 8-1/8-2) ou utilitários em migração (Tabela 8-1); para a maioria dos códigos homogêneos de baixa/média mudança, escolha Bibliotecas Compartilhadas particionadas funcionalmente e SEMPRE versionadas — nunca use LATEST nem ignore depreciação ('a nona falácia: versionar é simples', Tabela 8-2).

O Capítulo 8 abre (quarta-feira, 2 de fevereiro, 15:15) com Skyler, Sydney e Taylen discutindo se o código compartilhado da Sysops Squad deve ir em uma única DLL, em várias DLLs finas ou em um serviço compartilhado de autorização — até Addison intervir com análise estruturada de trade-offs. Bordões anti-DRY como 'reuse is abuse!', 'share nothing!' e WET ('Write every time' / 'Write everything twice') alertam contra acoplamento cego, mas quatro padrões concretos cobrem todo cenário real: Replicação de Código, Biblioteca Compartilhada, Serviço Compartilhado e Sidecars/Service Mesh.

Padrão 1 — Replicação de Código (pp. 221–223, Figura 8-2, Tabela 8-1): copia o código em cada repositório de serviço, preservando contextos delimitados e zero compartilhamento ao alto custo de inconsistência, correções penosas e falta de versionamento. Válido APENAS para (a) marcadores estáticos minúsculos sem lógica — ilustrados por @ServiceEntrypoint em Java (Exemplo 8-1, citando 97 Things Every Java Programmer Should Know Cap. 89) e [ServiceEntrypoint] em C# (Exemplo 8-2) — ou (b) tactical-forking de um Utility.cs legado durante migração de monólito para cada serviço podar e evoluir sua cópia.

Padrão 2 — Biblioteca Compartilhada (pp. 223–227, Figuras 8-3..8-5, Tabela 8-2): artefato externo em compilação (JAR, DLL, GEM) com latência zero, sem SPOF remoto e segurança em compilação, regido por dois trade-offs: (1) Granularidade (Gestão de Dependências vs. Controle de Mudanças): uma SharedStuff.jar grossa facilita dependências mas força TODOS os 5 serviços a retestar/reimplantar quando C7 muda (Figura 8-4); bibliotecas finas particionadas funcionalmente isolam C7 apenas aos Serviços D e E (Figura 8-5) ao custo de uma matriz de dependências densa que rapidamente lembra uma 'grande bola de lama distribuída' ou 'monólito distribuído' (big ball of distributed mud / distributed monolith, p. 225; imagine 200 serviços x 40 libs). Os autores recomendam priorizar CONTROLE DE MUDANÇAS — separe áreas estáveis (formatadores, segurança) em bibliotecas menores! (2) Versionamento ('a nona falácia da computação distribuída: versionar é simples', p. 226): SEMPRE versione (Validation.jar v1.5 libera 1 serviço sem travar 9), comunique mudanças (mesmo usando JFrog Artifactory!), prefira Depreciação Customizada (2–3 versões para Security.jar estável vs. 10 versões para Calculators.jar semanal) sobre Depreciação Global (4 versões fixas gera churn significativo — 'o reteste e redeploy constante de serviços', p. 226), lembre que bugs críticos furam qualquer depreciação e NUNCA fixe LATEST (quebra hotfixes emergenciais!).

### Princípio: Prefira Bibliotecas Compartilhadas Versionadas e Particionadas Funcionalmente a JARs Monolíticos ou Pinos LATEST
- **Regra:** Reserve Replicação de Código estritamente para marcadores estáticos sem lógica; para código homogêneo de baixa/média volatilidade, use bibliotecas compartilhadas particionadas funcionalmente com versões fixadas explícitas e janelas customizadas de depreciação.
- **Por que vale:** Bibliotecas finas versionadas preservam segurança e latência zero em compilação enquanto impedem que uma única classe volátil force deploys em todo o ecossistema.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Apresenta WET vs. DRY e os 4 padrões de reuso (pp. 220–221, Figura 8-1).
- Fornece exemplos Java e C# de marcadores para Replicação de Código (Exemplos 8-1 e 8-2, p. 222) e Tabela 8-1 completa (p. 223).
- Analisa granularidade grossa vs. fina de Bibliotecas Compartilhadas (Figuras 8-3..8-5), cunha a 'nona falácia da computação distribuída: versionar é simples', compara Depreciação Customizada vs. Global (Security.jar 2–3 vs. Calculators.jar 10 vs. global 4), proíbe LATEST e traz a Tabela 8-2 completa (pp. 223–227).

**Inferência:**
- Combinar checagens de pinagem no CI (bloqueando LATEST/SNAPSHOT) com calendários de depreciação por biblioteca transforma a 'nona falácia' em higiene operacional gerenciável.

*O blueprint abaixo reproduz os Exemplos 8-1 e 8-2 fielmente da p. 222 junto ao contraste de política de depreciação da p. 226.*

### Exemplo Prático (Criado): Replicação de Marcadores Estáticos (Exemplos 8-1 e 8-2) e Política Customizada de Depreciação
- **Cenário:** Marcar entrypoints de serviços por replicação sem criar microbiblioteca e governar versões de bibliotecas entre módulos estáveis e voláteis.
- **Implementação:** Replique anotações marcadoras vazias (Ex. 8-1/8-2) e aplique janelas customizadas de retenção de versões por taxa de mudança em vez de teto global fixo.

```text
// Example 8-1 (Java, p. 222) — zero logic -> safe to replicate!
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
public @interface ServiceEntrypoint {}

// Example 8-2 (C#, p. 222) — zero logic -> safe to replicate!
[AttributeUsage(AttributeTargets.Class)]
class ServiceEntrypoint : Attribute {}

# Shared Library Versioning Policy (pp. 225-227):
#   - Partition by stability: Security.jar (slow -> keep 2-3 versions) vs. Calculators.jar (weekly -> keep 10 versions)
#   - NEVER pin LATEST (breaks emergency production hotfixes!)
#   - Alert impacted teams explicitly on release (do not rely passively on Artifactory)
```

- **Resultado:** Evita empacotar marcadores triviais em excesso enquanto protege a velocidade do time contra retrabalho de atualização de bibliotecas.

### Como Aplicar
1. Use Replicação de Código APENAS para anotações/atributos sem lógica ou tactical forks pontuais em migração de monólito.
2. Divida bibliotecas compartilhadas por fronteiras funcionais/estabilidade (formatadores, segurança, calculadoras) em vez de uma SharedStuff.jar.
3. Imponha pinagem explícita de versão semântica nos builds (CI rejeitando LATEST).
4. Defina janelas customizadas de depreciação por biblioteca conforme sua cadência de commits e comunique lançamentos aos times consumidores.
- **Onde usar:** Stacks tecnológicas homogêneas (todo Java, todo .NET, etc.) com taxa de mudança baixa a moderada no código compartilhado.
- **Quando NÃO usar:** Ambientes poliglotas (Java + Python + Go + Node) onde bibliotecas exigem reimplementar lógica em cada linguagem, ou código de altíssima volatilidade.
- **Verificação:** Zero builds de produção referenciam LATEST, e toda biblioteca compartilhada limita-se a uma única capacidade funcional coesa?

### Trade-Offs e Erros Comuns
- **Bibliotecas Compartilhadas Grossas vs. Finas?** Bibliotecas grossas minimizam fiação de dependências mas maximizam raio de impacto e retestes a cada mudança; bibliotecas finas isolam impacto ao custo de gerenciar mais versões e matrizes (autores preferem controle fino de mudanças).
- [Erro comum] Fixar bibliotecas compartilhadas em LATEST, quebrando hotfixes urgentes com mudanças transitivas não verificadas.
- [Erro comum] Jogar todas as classes compartilhadas em uma única SharedStuff.jar / Common.dll.
- [Erro comum] Aplicar um único teto global de depreciação (ex.: 4 versões) tanto para libs anuais de segurança quanto calculadoras semanais.

### Links
- [extends] **pragmatic-programmer/ch02-a-pragmatic-approach**: Refina o DRY em sistemas distribuídos mostrando quando duplicação estratégica (WET / replicação) supera acoplamento prematuro.

- **Termos de busca:** code replication WET DRY ServiceEntrypoint Example 8-1 Example 8-2 shared library coarse fine granularity ninth fallacy versioning custom global deprecation LATEST JFrog Artifactory Table 8-1 Table 8-2

---

## §8.2 · Padrão Serviço Compartilhado: Trade-Offs de Reuso em Runtime vs. Bibliotecas (pp. 228–234)

> **Ideia simples:** Um Serviço Compartilhado expõe funcionalidade comum pela rede em runtime (exigindo composição, nunca herança) — eliminando duplicação poliglota e redeploys de chamadores em lógica volátil, mas introduzindo quatro custos operacionais severos ausentes em bibliotecas: risco de quebra em runtime e versionamento complexo de URI/protocolos (Exemplo 8-3), latência de rede/segurança, escala acoplada e exposição a falhas (Tabela 8-3).

O padrão Serviço Compartilhado (Figura 8-6, pp. 228–234) coloca funcionalidades comuns em um serviço implantado separadamente em runtime — exigindo composição arquitetural em vez de herança (citando Thoughtworks e Martin Fowler). Brilha em ambientes poliglotas (eliminando duplicação em várias linguagens) e em lógica de altíssima volatilidade onde reimplantar dezenas de chamadores destruiria a agilidade.

Contudo, trocar bibliotecas em compilação por serviços compartilhados em runtime cria quatro penalidades arquiteturais concretas comparadas diretamente nas Figuras 8-7 a 8-11: (1) Risco de Mudança e Versionamento em Runtime (Figuras 8-7 e 8-8): implantar uma mudança atualiza todos os chamadores sem reimplantá-los, MAS qualquer bug quebra todos ao vivo em produção! Versionamento de endpoint (Exemplo 8-3: app/1.0/discountcalc -> app/1.4/discountcalc) ainda obriga alterar configuração nos chamadores, torna subjetivo quando criar nova versão e complica quando chamadores misturam REST, gRPC e mensageria. (2) Desempenho / Latência (Figura 8-9): cada chamada paga latência de rede + segurança (mitigada parcialmente por gRPC ou filas assíncronas request/reply com correlation ID, citando Java Message Service 2e de Mark Richards). (3) Escalabilidade (Figura 8-10): sempre que chamadores escalam, o serviço compartilhado precisa escalar junto. (4) Tolerância a Falhas (Figura 8-11): se o serviço compartilhado cair, todos os dependentes param.

A Tabela 8-3 resume todas as 4 Vantagens (alta volatilidade, sem duplicação poliglota, preserva contexto delimitado, sem compartilhamento estático) contra todas as 5 Desvantagens (versionamento difícil, latência, risco de tolerância a falhas/disponibilidade, gargalo de escala, risco de mudanças em runtime). Use Serviços Compartilhados principalmente em ecossistemas poliglotas ou capacidades altamente voláteis — nunca por padrão em código homogêneo estável.

### Princípio: Pague o Custo de Runtime de Serviço Compartilhado Apenas em Stacks Poliglotas ou Lógica Realmente Volátil
- **Regra:** Antes de encapsular código compartilhado em um Serviço Compartilhado remoto, verifique no histórico do VCS se a taxa de mudança é realmente alta OU se linguagens heterogêneas inviabilizam bibliotecas compiladas.
- **Por que vale:** Se o código compartilhado muda pouco em stack homogênea, um Serviço Compartilhado paga impostos de latência, SPOF, escala e risco em runtime por ganho real zero de agilidade.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Exige composição sobre herança para Serviços Compartilhados (p. 228, citando Thoughtworks e Fowler).
- Compara Serviço Compartilhado vs. Biblioteca em Risco de Mudança (Figs. 8-7 e 8-8 + versionamento de URI Ex. 8-3 p. 230), Desempenho (Fig. 8-9, gRPC e filas assíncronas com correlation ID p. 231), Escalabilidade (Fig. 8-10, p. 232), Tolerância a Falhas (Fig. 8-11, p. 233) e Tabela 8-3 completa (p. 233).

**Inferência:**
- Note o pequeno erro tipográfico na legenda impressa do Exemplo 8-3 ('Discount calendar' em vez de 'Discount calculator', enquanto a URI mostra discountcalc) — registrar a URI exata evita confusão.

*O blueprint abaixo reproduz o Exemplo 8-3 fielmente da p. 230 junto à checagem de 4 eixos Serviço Compartilhado vs. Biblioteca.*

### Exemplo Prático (Criado): Versionamento de URI em Serviço Compartilhado (Exemplo 8-3) e Checklist de 4 Eixos
- **Cenário:** Versionar um serviço compartilhado volátil Discount Calculator acessado por múltiplos serviços poliglotas.
- **Implementação:** Compare versionamento de endpoint (Ex. 8-3) e mitigações de latência/escala/SPOF (gRPC, filas assíncronas, réplicas) contra uma biblioteca compartilhada.

```text
# Example 8-3: Endpoint versioning for a shared service (p. 230)
app/1.0/discountcalc?orderid=123
app/1.1/discountcalc?orderid=123
app/1.2/discountcalc?orderid=123
app/1.3/discountcalc?orderid=123
latest change -> app/1.4/discountcalc?orderid=123

# Shared Service Mitigations (pp. 231-233):
#   - Performance:     gRPC or async request/reply queues with correlation ID
#   - Scalability:     Autoscale shared service in lockstep with caller spikes
#   - Fault Tolerance: Multiple redundant instances + circuit breakers/fallbacks
```

- **Resultado:** Esclarece por que serviços compartilhados carregam complexidade operacional muito maior do que bibliotecas compiladas salvo quando poliglotismo ou alta volatilidade justificam.

### Como Aplicar
1. Confirme que a lógica compartilhada funciona via composição (chamada remota sem estado) e não herança.
2. Verifique se stacks poliglotas heterogêneas OU alta volatilidade no VCS justificam chamada remota.
3. Planeje estratégia de versionamento multiprotocolo (REST/gRPC/mensageria) e retrocompatibilidade antes de lançar.
4. Provisione instâncias redundantes, autoescala alinhada aos chamadores e gRPC/mensageria assíncrona em caminhos sensíveis a latência.
- **Onde usar:** Ecossistemas poliglotas de microsserviços ou calculadoras/regras compartilhadas em rápida evolução.
- **Quando NÃO usar:** Código compartilhado estável em stack de linguagem única ou caminhos quentes de latência ultrabaixa.
- **Verificação:** Você verificou o histórico do VCS para confirmar alta volatilidade real antes de pagar custos de latência e SPOF de Serviço Compartilhado?

### Trade-Offs e Erros Comuns
- **Serviço Compartilhado (Runtime) vs. Biblioteca Compartilhada (Compilação)?** Serviço Compartilhado vence em reuso poliglota e agilidade sob alta volatilidade sem reimplantar chamadores; Biblioteca Compartilhada vence em latência, escala automática, tolerância a falhas e segurança em compilação.
- [Erro comum] Assumir por intuição que código compartilhado é 'volátil demais para biblioteca' sem checar o histórico git (como Taylen fez no ADR-08!).
- [Erro comum] Expor um Serviço Compartilhado com endpoint único sem versão quebrando todos os chamadores ao vivo em deploys rotineiros.

### Links
- [connects] **arch-hard-parts/ch13-contracts**: O risco de quebra em runtime de serviços compartilhados motiva os contratos rígidos vs. soltos e consumer-driven contracts do Capítulo 13.

- **Termos de busca:** shared service composition vs inheritance runtime change risk endpoint versioning Example 8-3 discountcalc gRPC correlation ID scalability fault tolerance Table 8-3

---

## §8.3 · Sidecars, Service Mesh, Acoplamento Ortogonal e ADR-07 (Apenas Infraestrutura Operacional) (pp. 234–242)

> **Ideia simples:** Em microsserviços, duplique modelos de domínio para manter desacoplamento — mas CONSOLIDE capacidades operacionais transversais (monitoramento, logging, service discovery, auth, circuit breakers) em um Sidecar acoplado a cada serviço via Service Mesh. Esse padrão de reuso ortogonal (Decorator arquitetural inspirado na Arquitetura Hexagonal de Cockburn) é estritamente para acoplamento operacional — NUNCA classes de domínio como Address ou Customer, e deixe fora utilitários usados por <50% dos times (ADR-07).

Enquanto microsserviços preferem intencionalmente duplicação a acoplamento para entidades de DOMÍNIO ('Duplicação é preferível a acoplamento', p. 234 — passando Customer em pares chave-valor JSON soltos), deixar capacidades OPERACIONAIS (monitoramento, logging, authn/authz, circuit breakers) por conta de cada time gera caos operacional e atualizações impossíveis. Inspirados pela Arquitetura Hexagonal / Portas e Adaptadores de Alistair Cockburn (Figura 8-12 — destacando a diferença moderna do DDD onde microsserviços mantêm schemas/transacionalidade DENTRO do interior em vez de adaptador plugável), times separam lógica de domínio da infraestrutura operacional (Figura 8-13), extraem preocupações operacionais para um Sidecar conectado por um Plano de Serviço (Figura 8-14) e interligam todos os sidecars (governados por funções de aptidão) formando um Service Mesh (Figura 8-15).

Sidecar/Service Mesh é um padrão de REUSO ORTOGONAL (box 'Orthogonal Coupling', p. 238): assim como retas ortogonais cruzam-se em ângulo reto com independência, preocupações operacionais cruzam serviços de domínio sem emaranhar lógica de negócio — atuando como o equivalente arquitetural do padrão Decorator da Gang of Four (p. 239). A Tabela 8-4 resume seus trade-offs: acoplamento isolado consistente, coordenação unificada de infraestrutura e propriedade flexível (por time, centralizada ou híbrida) vs. precisar de um sidecar por plataforma (em ambientes poliglotas sem mesh padronizado) e risco de inchaço do sidecar.

Na Saga Sysops Squad (quinta-feira, 10 de fevereiro, 10:34, pp. 239–242), Sydney e Taylen sofrem com logs duplicados (tanto a biblioteca Message Dispatch quanto o serviço escrevem logs) e consultam Addison. Addison explica que um time dedicado de infraestrutura compartilhada cuidará de um Sidecar + Service Mesh (governado por funções de aptidão no pipeline) cobrindo exatamente cinco capacidades operacionais — Monitoramento, Logging, Service discovery, Autenticação e Autorização — enquanto PROÍBE estritamente classes de domínio como Address ou Customer (que devem ir em contratos). Para utilitários técnicos de nicho como JSONtoXML usado por apenas 5 de 16–17 times (<50%), Sydney e Addison aplicam o trade-off exato (quantos times precisam vs. overhead imposto a quem não usa) e deixam JSONtoXML FORA do sidecar — ratificado no ADR-07 completo ('ADR: Using a Sidecar for Operational Coupling', pp. 241–242).

### Princípio: Use Sidecars e Service Mesh Estritamente Para Acoplamento Operacional Ortogonal — Nunca Modelos de Domínio
- **Regra:** Coloque infraestrutura operacional universal (monitoramento, logging, discovery, auth) no sidecar, exclua totalmente classes de domínio e admita utilitários compartilhados apenas se usados por clara maioria (>50%) dos times.
- **Por que vale:** Manter o sidecar enxuto e estritamente operacional impede que ele se transforme em um monólito distribuído inchado acoplando todos os serviços.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Contrasta 'Duplicação é preferível a acoplamento' em microsserviços vs. acoplamento em SBA (p. 234) e traça a origem de Sidecars na Arquitetura Hexagonal de Alistair Cockburn (Figura 8-12, p. 235), mostrando separação operacional (Fig. 8-13), Plano de Serviço (Fig. 8-14), Service Mesh (Fig. 8-15), box Acoplamento Ortogonal (p. 238), analogia GoF Decorator (p. 239) e Tabela 8-4 completa (p. 239).
- Narra a Saga Sysops Squad (10 fev, 10:34, pp. 239–242): logs duplicados da biblioteca Message Dispatch, proibição de Address/Customer no sidecar, exclusão de JSONtoXML (5 de 16–17 times, <50%) e ADR-07 completo listando todas as 5 capacidades do sidecar (Monitoramento, Logging, Service discovery, Autenticação, Autorização).

**Inferência:**
- Note como funções de aptidão no CI/CD (testes automatizados verificando o vínculo do sidecar) tornam um Service Mesh confiável — sem governança automatizada, times saem de conformidade.

*O blueprint abaixo reproduz o ADR-07 completo (pp. 241–242) mais a regra de >50% de adoção para utilitários.*

### Exemplo Prático (Criado): ADR-07 Completo (Sidecar Para Acoplamento Operacional) e Gate de Inclusão no Sidecar
- **Cenário:** Resolver logs duplicados nos serviços da Sysops Squad e decidir se JSONtoXML e Address pertencem ao novo sidecar.
- **Implementação:** Ratifique o ADR-07 com 5 capacidades operacionais universais mantidas pelo time de infraestrutura compartilhada, barrando modelos de domínio e utilitários <50%.

```text
=== ADR-07: Using a Sidecar for Operational Coupling (pp. 241-242) ===
Context:      Every microservice needs consistent operational behavior; per-team ownership causes drift & double logging.
Decision:     Use a Sidecar + Service Mesh owned by a dedicated Shared Infrastructure Team (service teams = customers).
              Provided capabilities: (1) Monitoring, (2) Logging, (3) Service discovery, (4) Authentication, (5) Authorization.
Consequences: (1) NEVER add domain classes (e.g., Address, Customer) to the sidecar -> use contracts instead!
              (2) Only admit shared operational utilities when enough teams need them (JSONtoXML: 5/16-17 < 50% -> EXCLUDED).
```

- **Resultado:** Elimina logs duplicados e garante atualizações consistentes em todos os serviços sem inchar o sidecar.

### Como Aplicar
1. Liste preocupações operacionais transversais que todo serviço deve implementar uniformemente (monitoramento, logging, discovery, auth, circuit breakers).
2. Defina propriedade clara do sidecar (time central de infra tratando times de serviço como clientes, ou federado) com funções de aptidão no pipeline.
3. Rejeite toda proposta de colocar entidades de domínio (Address, Customer) no sidecar.
4. Submeta adições de utilitários técnicos ao critério de adoção (>50% dos times) vs. overhead em quem não usa.
- **Onde usar:** Ecossistemas de microsserviços multitime ou poliglotas que exigem observabilidade, segurança, roteamento e resiliência uniformes.
- **Quando NÃO usar:** Sistemas monolíticos pequenos ou SBA de 3–5 serviços onde um service mesh adiciona muito mais complexidade operacional do que valor.
- **Verificação:** Uma função de aptidão automatizada no CI verifica o vínculo do sidecar E confirma zero pacotes de domínio dentro do artefato do sidecar?

### Trade-Offs e Erros Comuns
- **Sidecar/Service Mesh Centralizado vs. Bibliotecas Operacionais Por Time?** Sidecars entregam atualizações uniformes e governança ortogonal entre times, mas adicionam complexidade de infraestrutura, builds por plataforma em ambientes heterogêneos e risco de inchaço se mal filtrados.
- [Erro comum] Colocar entidades de domínio (Address, Customer) em um sidecar, recriando silenciosamente acoplamento de domínio entre microsserviços.
- [Erro comum] Adicionar bibliotecas de nicho usadas por <50% dos times (como JSONtoXML de mainframe) no sidecar de todos os serviços.

### Links
- [connects] **arch-hard-parts/ch14-managing-analytical-data**: O Capítulo 14 reutiliza a mesma ideia de acoplamento ortogonal Sidecar/Mesh para planos de dados operacionais/analíticos em Data Mesh.

- **Termos de busca:** sidecar service mesh hexagonal architecture Alistair Cockburn ports adapters orthogonal coupling GoF Decorator Table 8-4 ADR-07 JSONtoXML 50% rule Message Dispatch double logging

---

## §8.4 · Quando o Reuso Agrega Valor (Abstração + Baixa Taxa de Mudança), Plataformas e ADR-08 (pp. 242–247)

> **Ideia simples:** Reuso é uma das abstrações mais abusadas da arquitetura de software — o SOA inicial fracassou ao centralizar entidades voláteis como o Cliente de uma seguradora com 6 divisões (Figuras 8-16 e 8-17). A regra de ouro: 'Reuso nasce da abstração, mas é operacionalizado pela BAIXA TAXA DE MUDANÇA' (como SOs, OSS maduro e Plataformas bem encapsuladas). No ADR-08, conferir o histórico real do git prova que a lógica SQL de chamados da Sysops Squad é estável — favorecendo uma Biblioteca Compartilhada DLL em vez de um Ticket Data Service.

Por que desenvolvedores reutilizam sistemas operacionais e frameworks open-source maduros sem dor enquanto iniciativas corporativas internas de 'reuso' colapsam em caos frágil? Usando uma grande seguradora com seis divisões (Auto/Residencial, Vida, Comercial, Incapacidade, Sinistros, Viagem — Figura 8-16), os autores mostram como o SOA inicial guiado por orquestração tentou unificar a visão de Cliente de todas as divisões em um único serviço centralizado Customer (Figura 8-17). O resultado foi um desastre duplo: (1) complexidade inchada tentando atender todos os casos de borda das 6 divisões, e (2) fragilidade extrema onde qualquer mudança para uma divisão propaga quebras pela empresa inteira. A variável esquecida era a TAXA DE MUDANÇA: 'Reuso nasce da abstração, mas é operacionalizado pela baixa taxa de mudança' (p. 244). Organizações modernas operacionalizam reuso seguro via Plataformas — construindo APIs bem encapsuladas e fracamente acopladas em torno de capacidades de domínio para que a implementação interna evolua rápido enquanto o contrato externo muda devagar (antecipando o Cap. 13) — com uma limitação crítica: APIs fracamente acopladas ainda NÃO protegem a organização contra mudanças na semântica da informação trocada entre domínios, embora encapsulamento e design cuidadoso de contratos limitem quebras e fragilidade (p. 244).

A Saga final da Sysops Squad (terça-feira, 8 de fevereiro, 12:50, pp. 244–247) coloca todo o Capítulo 8 em prática: Ticket Creation (voltado ao cliente!), Ticket Assignment e Ticket Completion compartilham lógica SQL comum de chamados. Taylen propõe um Ticket Data Service remoto compartilhado (Figura 8-18) para abstração de banco e pool centralizado; Skyler propõe uma Biblioteca Compartilhada DLL compilada (Figura 8-19). Addison conduz uma análise baseada em hipótese ('Vamos assumir que o Data Service é melhor e testar'): (a) Ticket Creation atende clientes finais, logo chamadas remotas afetam desempenho e tolerância a falhas diretamente; (b) mudanças em runtime elevam risco e ainda obrigam testar os 3 serviços; (c) escalar Ticket Creation obriga escalar o Data Service junto; e (d) o ponto decisivo — inspecionar o histórico real do git prova que o código SQL compartilhado RARAMENTE muda! Até Taylen concorda quando evidência empírica substitui achismo. Addison registra o ADR-08 completo ('ADR: Use of a Shared Library for Common Ticketing Database Logic', p. 247) escolhendo a DLL versionada e aceitando suas duas Consequências (retestar/reimplantar os serviços de chamados em mudanças de lógica SQL + pools de conexão próprios por instância).

### Princípio: Reuso Nasce da Abstração, Mas É Operacionalizado Pela Baixa Taxa de Mudança
- **Regra:** Nunca julgue candidatos a reuso apenas pela semelhança de abstração — meça a taxa histórica de mudança no controle de versão antes de compartilhar código, serviços ou entidades canônicas de domínio.
- **Por que vale:** Ativos compartilhados de alta volatilidade viram gargalos organizacionais e zonas frágeis de impacto, enquanto abstrações de baixa mudança (SOs, bibliotecas estáveis, APIs de plataforma encapsuladas) multiplicam alavancagem de engenharia com segurança.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Ilustra o desastre de reuso excessivo do SOA inicial via seguradora de 6 divisões (Figuras 8-16 e 8-17, pp. 242–243), enuncia a máxima 'Reuso deriva da abstração mas é operacionalizado pela baixa taxa de mudança' (p. 244) e conecta a Reuso via Plataformas (p. 244).
- Percorre a Saga Sysops Squad (8 fev, 12:50, pp. 244–247): Ticket Data Service de Taylen (Fig. 8-18) vs. DLL Compartilhada de Skyler (Fig. 8-19), método de trade-off por hipótese de Addison + inspeção do histórico git, e ADR-08 completo (p. 247).

**Inferência:**
- Note a técnica de facilitação baseada em hipótese de Addison ('Assuma que a Opção A é a melhor, liste negativos E positivos antes de checar o repositório') — ela desarma posturas defensivas e transforma debates polarizados em descoberta empírica conjunta.

*O blueprint abaixo reproduz o ADR-08 completo (p. 247) junto ao seletor dos 4 padrões de reuso.*

### Exemplo Prático (Criado): ADR-08 Completo (Biblioteca Compartilhada DLL Para Lógica SQL de Chamados) e Seletor de Padrões
- **Cenário:** Escolher entre um Ticket Data Service remoto compartilhado e uma DLL compartilhada compilada entre Ticket Creation, Assignment e Completion.
- **Implementação:** Execute análise de trade-offs baseada em hipótese, cheque a volatilidade real no git e ratifique o ADR-08.

```text
=== ADR-08: Use of a Shared Library for Common Ticketing Database Logic (p. 247) ===
Context:      Ticket Creation (customer-facing!), Assignment, and Completion share common SQL query/update logic.
Decision:     Use a versioned Shared Library (DLL) instead of a Shared Ticket Data Service:
              (1) Better perf, scalability & fault tolerance for customer-facing Ticket Creation;
              (2) Git repo history proves DB logic is stable (low churn);
              (3) Compile-time versioning lowers change risk & cuts extra HTTP traffic/service coupling.
Consequences: (1) DB logic changes require retesting & redeploying ticketing services (lower agility for DB logic);
              (2) Each service instance must manage its own database connection pool.

=== Chapter 8 Quick Reuse Pattern Selector ===
  Static zero-logic marker / one-off fork  -> Code Replication (Table 8-1)
  Homogeneous + low/moderate churn         -> Fine-grained versioned Shared Library (Table 8-2)
  Polyglot OR high volatility (composition)-> Shared Service (Table 8-3)
  Universal operational plumbing (>50%)    -> Sidecar + Service Mesh (Table 8-4)
```

- **Resultado:** Substitui opinião por evidência empírica do histórico git e casa cada problema de reuso com o padrão cujos trade-offs melhor se encaixam.

### Como Aplicar
1. Antes de consolidar qualquer entidade 'comum' (como Customer), verifique se divisões diferentes têm visões divergentes e alta taxa de mudança — se sim, mantenha modelos separados por contexto delimitado.
2. Ao debater Biblioteca Compartilhada vs. Serviço Compartilhado, conduza uma sessão baseada em hipótese e inspecione a frequência real de commits no git.
3. Para capacidades de domínio entre áreas que precisem ser compartilhadas, exponha uma Plataforma encapsulada com contrato de API estável e fracamente acoplado.
- **Onde usar:** Governança de arquitetura corporativa, design de engenharia de plataforma e debates de compartilhamento de código em microsserviços.
- **Quando NÃO usar:** Nunca persiga modelos canônicos corporativos de 'serviço único de Cliente' apenas porque vários times usam o mesmo substantivo.
- **Verificação:** Você mediu a taxa real de commits no git antes de propor biblioteca compartilhada, serviço compartilhado ou API de plataforma?

### Trade-Offs e Erros Comuns
- **Duplicação em Contextos Delimitados vs. Reuso Canônico Centralizado?** Serviços canônicos centralizados maximizam reuso teórico mas criam schemas inchados e ondas de quebra pela empresa quando a taxa de mudança é alta; duplicação por contexto delimitado aceita redundância controlada em troca de evolução independente.
- [Erro comum] Construir um super-serviço corporativo centralizado 'Customer' ligando 6 divisões de negócio distintas (Figura 8-17).
- [Erro comum] Escolher Serviço Compartilhado sobre Biblioteca Compartilhada sem inspecionar a volatilidade real no histórico do VCS.

### Links
- [connects] **arch-hard-parts/ch05-component-based-decomposition-patterns**: Resolve como componentes comuns consolidados no Capítulo 5 (como Notification ou código SQL compartilhado) devem ser empacotados após distribuir os serviços.
- [applies] **aposd/ch04-modules-should-be-deep**: O reuso via Plataformas com APIs estreitas e estáveis escondendo mudanças internas rápidas reflete diretamente o ideal de módulos profundos de Ousterhout.

- **Termos de busca:** reuse adds value slow rate of change abstraction insurance company centralized Customer service platforms hypothesis-based trade-off Ticket Data Service shared DLL ADR-08 Taylen Skyler Addison

---

## Todas as 19 Figuras Inspecionadas (Redesenhos Originais)

### Figure 8-1 (p. 220, PDF 238) — Reuso de Código É Uma Parte Difícil da Arquitetura Distribuída
- **O que mostra:** Cinco serviços distribuídos precisando compartilhar classes comuns C1–C7 (formatadores, calculadoras, validadores, logging), levantando a escolha entre 4 padrões.
- **Como ler:** Observe as setas tracejadas com interrogações vermelhas ligando classes C1–C7 aos Serviços A–E.
- **Insight:** Bordões como 'reuse is abuse' e WET reagem contra DRY cego, mas sistemas reais precisam escolher deliberadamente entre Replicação, Bibliotecas, Serviços e Sidecars.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-1.svg

```text
[Service A..E] <--?-- [C1 C2 C3 C4 C5 C6 C7 shared class files]
```

### Figure 8-2 (p. 221, PDF 239) — Replicação de Código: Funcionalidade Copiada em Cada Serviço
- **O que mostra:** Copia a classe C1 diretamente em cada repositório de serviço (Serviços A–E) para uma arquitetura share-nothing.
- **Como ler:** Veja cinco caixas C1 idênticas dentro dos Serviços A a E sem dependências externas.
- **Insight:** Útil APENAS para código estático minúsculo (como @ServiceEntrypoint nos Ex. 8-1/8-2) ou utilitários em migração — péssimo quando surgem bugs ou mudanças.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-2.svg

```text
[Svc A: C1] [Svc B: C1] [Svc C: C1] [Svc D: C1] [Svc E: C1]
```

### Figure 8-3 (p. 224, PDF 242) — Biblioteca Compartilhada: Código Comum Consolidado em Compilação
- **O que mostra:** Classes C1–C7 empacotadas em artefato externo JAR/DLL vinculado aos Serviços A–E em tempo de compilação.
- **Como ler:** Siga as setas tracejadas de compilação da Biblioteca Compartilhada para cada serviço.
- **Insight:** Vínculo em compilação elimina penalidades de latência, escala e tolerância a falhas em runtime enquanto permite versionamento seguro.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-3.svg

```text
[Service A..E] <--compile-- [Custom Shared Library: C1..C7]
```

### Figure 8-4 (p. 224, PDF 242) — Biblioteca Compartilhada Grossa: Poucas Dependências, Controle de Mudança Fraco
- **O que mostra:** Uma biblioteca grossa única (SharedStuff.jar) mantém dependências simples, mas mudar C7 força TODOS os 5 serviços (triângulos vermelhos) a retestar e reimplantar.
- **Como ler:** Veja o triângulo vermelho em C7 propagando-se para todos os serviços A–E.
- **Insight:** Evite bibliotecas monolíticas 'SharedStuff.jar' — depreciação de versões ou correções urgentes disparam retrabalho em todo o ecossistema.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-4.svg

```text
[A▲] [B▲] [C▲] [D▲] [E▲] <-- [1 Coarse Library: C1..C7▲]
```

### Figure 8-5 (p. 225, PDF 243) — Bibliotecas Compartilhadas Finas: Controle de Mudança Fino, Dependências Complexas
- **O que mostra:** Dividir C1–C7 em 5 bibliotecas particionadas funcionalmente limita uma mudança em C7 apenas aos Serviços D e E (triângulos vermelhos), ao custo de matriz de dependências mais densa.
- **Como ler:** Compare os Serviços verdes intactos A, B e C com os impactados D e E.
- **Insight:** Autores recomendam priorizar controle de mudanças sobre gestão de dependências: particione bibliotecas por estabilidade funcional.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-5.svg

```text
[A✓ B✓ C✓ D▲ E▲] <-- [C1] [C2,C3] [C4] [C5,C6] [C7▲]
```

### Figure 8-6 (p. 228, PDF 246) — Serviço Compartilhado: Funcionalidade Comum em Tempo de Execução
- **O que mostra:** Serviços A, B e C invocam capacidades compartilhadas C1–C3 remotamente pela rede via composição (nunca herança).
- **Como ler:** Siga as linhas tracejadas remotas de Serviços A, B e C até o Serviço Compartilhado à direita.
- **Insight:** Ideal para ambientes poliglotas e alta volatilidade quando o código funciona via composição — mas traz trade-offs de risco em runtime, latência, escala e falhas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-6.svg

```text
[Svc A, B, C] --remote--> [Shared Service: C1, C2, C3]
```

### Figure 8-7 (p. 229, PDF 247) — Benefício do Serviço Compartilhado: Mudanças Sem Reimplantar Chamadores
- **O que mostra:** Modificar C1 (triângulo vermelho) dentro do Serviço Compartilhado disponibiliza a mudança aos Serviços A, B e C sem reimplantá-los.
- **Como ler:** Note que os Serviços verdes A, B e C permanecem intocados enquanto C1 é atualizado no Serviço Compartilhado.
- **Insight:** Alta agilidade de deploy é a faca de dois gumes do vínculo em runtime — ótima quando retrocompatível, perigosa quando quebra.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-7.svg

```text
[A✓ B✓ C✓ (no redeploy)] --remote--> [Shared Service: C1▲, C2, C3]
```

### Figure 8-8 (p. 229, PDF 247) — Risco do Serviço Compartilhado: Mudanças em Runtime Podem Quebrar Todos
- **O que mostra:** Como o vínculo ocorre em runtime e não em compilação, uma mudança defeituosa em C1 quebra Serviços A, B e C ao vivo em produção (exclamações vermelhas).
- **Como ler:** Contraste esse raio de falha em produção com a visão otimista da Figura 8-7.
- **Insight:** Versionamento de endpoints em runtime (Exemplo 8-3) é muito mais difícil e subjetivo do que versionar bibliotecas em compilação, especialmente entre REST/gRPC/mensageria.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-8.svg

```text
[A !] [B !] [C !] --remote--> [Shared Service: C1▲ BROKEN!]
```

### Figure 8-9 (p. 231, PDF 249) — Serviço Compartilhado Introduz Latência de Rede e Segurança
- **O que mostra:** Comparação lado a lado: Serviço Compartilhado paga latência de rede+segurança a cada chamada (mitigada parcialmente por gRPC ou filas assíncronas com correlation ID), enquanto Biblioteca Compartilhada roda em processo com latência zero.
- **Como ler:** Compare o salto remoto tracejado à esquerda com as chamadas verdes embutidas C1–C3 à direita.
- **Insight:** Nunca mova código de caminho quente e baixa volatilidade para trás da rede sem medir o impacto de latência.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-9.svg

```text
Shared Svc: [A] --net/sec latency--> [Shared]  |  Shared Lib: [A (C1..C3)] 0ms latency
```

### Figure 8-10 (p. 232, PDF 250) — Serviços Compartilhados Precisam Escalar Junto Com os Chamadores
- **O que mostra:** Comparação lado a lado: escalar o Serviço A exige escalar coordenadamente o Serviço Compartilhado, enquanto código de Biblioteca Compartilhada escala automaticamente dentro de cada instância do Serviço A.
- **Como ler:** Note duas pilhas de instâncias a coordenar à esquerda vs. uma única pilha autoescalável à direita.
- **Insight:** Serviços compartilhados viram gargalos ocultos de escala sempre que múltiplos chamadores sofrem picos simultâneos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-10.svg

```text
Shared Svc: [A xN] --> [Shared xN] (coordinated)  |  Shared Lib: [A(C1..C3) xN] (automatic)
```

### Figure 8-11 (p. 233, PDF 251) — Serviços Compartilhados Introduzem Riscos de Tolerância a Falhas
- **O que mostra:** Comparação lado a lado: se o Serviço Compartilhado cair (X vermelho), o Serviço A falha (!); Biblioteca Compartilhada compilada não possui modo de falha remoto.
- **Como ler:** Contraste o par vermelho em falha à esquerda com o Serviço A verde autossuficiente à direita.
- **Insight:** Toda dependência síncrona em serviço compartilhado multiplica a exposição a quedas salvo se mitigada por replicação e fallbacks.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-11.svg

```text
Shared Svc: [A !] --> [Shared ✖]  |  Shared Lib: [A (C1..C3)] ✓
```

### Figure 8-12 (p. 235, PDF 253) — Arquitetura Hexagonal (Portas e Adaptadores — Alistair Cockburn)
- **O que mostra:** Hexágono interno de Lógica de Negócio isolado por Portas laranjas de adaptadores externos (REST API, Command, Event, Database Adapter) — precursor conceitual do padrão Sidecar.
- **Como ler:** Leia de fora para dentro: chamadores/filas/banco atingem adaptadores ligados à lógica de negócio apenas pelas portas.
- **Insight:** A Arquitetura Hexagonal inspirou sidecars — com uma diferença moderna de DDD: microsserviços mantêm schema e transacionalidade DENTRO do contexto delimitado em vez de tratar o banco como adaptador intercambiável.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-12.svg

```text
[Client/Queues/DB] -> [Adapters] -> (Ports) -> [Business Logic Hexagon]
```

### Figure 8-13 (p. 236, PDF 254) — Dois Microsserviços Compartilhando Capacidades Operacionais
- **O que mostra:** Cada microsserviço divide-se entre componentes únicos de Domínio (topo) e infraestrutura operacional idêntica (Circuit breaker, Logging, Monitoring, Auth) acima de seu banco.
- **Como ler:** Identifique os blocos roxos idênticos de Componente Operacional duplicados em ambos os microsserviços.
- **Insight:** Reconhecer a costura entre preocupações de domínio e infraestrutura operacional viabiliza o reuso ortogonal.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-13.svg

```text
[Svc 1: Domain + Operational(CB,Log,Mon) + DB]  |  [Svc 2: Domain + Operational(CB,Log,Mon) + DB]
```

### Figure 8-14 (p. 237, PDF 255) — Sidecars Conectados Por um Plano de Serviço Consistente
- **O que mostra:** Separa a infraestrutura operacional em um componente Sidecar dedicado em cada microsserviço, ligado por um Plano de Serviço compartilhado para governança e atualizações unificadas.
- **Como ler:** Observe a barra vertical roxa Service Plane conectando-se ao bloco Sidecar em ambos os microsserviços.
- **Insight:** Um sidecar garante monitoramento, logging, auth e circuit breakers uniformes entre times poliglotas sem vazar acoplamento de domínio.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-14.svg

```text
[Svc 1 (Domain+DB | Sidecar)] <---[Service Plane]---> [(Sidecar | Domain+DB) Svc 2]
```

### Figure 8-15 (p. 238, PDF 256) — Um Service Mesh É um Elo Operacional Entre Serviços
- **O que mostra:** Grade de 30 microsserviços (domínio verde + sidecar azul) cujos sidecars azuis se interconectam por elos âmbar formando um Service Mesh ortogonal unificado.
- **Como ler:** Note que as metades verdes de domínio ficam desacopladas enquanto as metades azuis de sidecar tecem uma malha operacional transversal.
- **Insight:** Funciona como um Decorator arquitetural da Gang of Four: decora todo serviço com comportamento operacional transversal ortogonal às fronteiras de domínio.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-15.svg

```text
[Domain|Sidecar] ==mesh== [Domain|Sidecar] ==mesh== [Domain|Sidecar] (orthogonal control plane)
```

### Figure 8-16 (p. 242, PDF 260) — Cada Domínio em Uma Seguradora Tem Sua Própria Visão de Cliente
- **O que mostra:** Seis divisões (Auto e Residencial, Vida, Comercial, Incapacidade, Sinistros/Casualty, Viagem) mantêm cada uma sua representação especializada de Cliente.
- **Como ler:** Compare os seis selos C coloridos mostrando projeções distintas de Cliente por contexto delimitado.
- **Insight:** Contextos delimitados permitem intencionalmente que cada domínio modele apenas os atributos de Cliente de que realmente precisa.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-16.svg

```text
[Auto(C)] [Life(C)] [Commercial(C)] [Disability(C)] [Casualty(C)] [Travel(C)]
```

### Figure 8-17 (p. 243, PDF 261) — Antipadrão: Unificar em um Serviço Centralizado de Cliente
- **O que mostra:** Antipadrão de reuso da era SOA inicial forçando todas as 6 divisões a um único serviço centralizado Customer inchado — dificultando usos simples e propagando ondas de quebra pela empresa inteira.
- **Como ler:** Siga as 6 setas vermelhas convergindo para o bloco central sobrecarregado e leia a regra de ouro na base.
- **Insight:** Reuso nasce da abstração, mas é operacionalizado pela BAIXA TAXA DE MUDANÇA — entidades internas voláteis são péssimos alvos de reuso!
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-17.svg

```text
[6 Divisions] ===brittle coupling===> [Bloated Centralized Customer Service] (FAIL)
```

### Figure 8-18 (p. 245, PDF 263) — Opção 1 (Rejeitada): Serviço Compartilhado Ticket Data
- **O que mostra:** Proposta de Taylen colocando lógica SQL comum de chamados atrás de um Ticket Data Service remoto chamado por Ticket Creation, Assignment e Completion.
- **Como ler:** Note Ticket Creation (voltado ao cliente) pagando latência remota, SPOF, escala e risco de runtime em cada consulta.
- **Insight:** Usando análise baseada em hipótese de Addison e checando o histórico git, prova-se que a lógica SQL é estável demais para justificar as penalidades de serviço compartilhado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-18.svg

```text
[Creation, Assignment, Completion] --remote--> [Ticket Data Svc] -> [(Ticket DB)] (REJECTED)
```

### Figure 8-19 (p. 245, PDF 263) — Opção 2 (ESCOLHIDA · ADR-08): Biblioteca Compartilhada DLL
- **O que mostra:** Opção escolhida de Skyler embutindo a lógica estável de banco de chamados em uma DLL compartilhada compilada dentro de Ticket Creation, Assignment e Completion.
- **Como ler:** Note zero salto remoto entre os serviços e o Ticket DB, com pools de conexão próprios por instância.
- **Insight:** Código de domínio compartilhado estável em stack homogênea é o caso clássico ideal para Biblioteca Compartilhada versionada (ADR-08).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-19.svg

```text
[Creation(DLL)] [Assignment(DLL)] [Completion(DLL)] ---> [(Ticket DB)] (CHOSEN · ADR-08)
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [CONTRADICTS] Istio Ambient Mode GA e Cilium v1.20.6 (2024–Dez 2026): Dataplanes por Nó com ztunnel/eBPF Eliminam o Custo de Memória e Ciclo de Vida de Sidecars por Serviço (2026-12-17)
- **Fonte primária:** https://github.com/cilium/cilium/releases/tag/v1.20.6 (Cilium & Istio Maintainers (CNCF Graduated Projects) · Cilium Official GitHub Release v1.20.6 (paired with Istio Ambient GA))
- **O que mudou:** Ambas as malhas de serviços graduadas pela CNCF — Cilium (v1.20.6 em dez 2026, executando mTLS L4, observabilidade e políticas no kernel Linux via eBPF) e Istio Ambient Mode (GA desde a v1.24 e consolidado até a v1.32.2 em dez 2026 com ztunnel em Rust por nó + proxies waypoint L7 opcionais) — eliminaram a obrigatoriedade de injetar um contêiner sidecar Envoy dedicado ao lado de cada instância de microsserviço.
- **Relação com o Cap. 5:** Contradiz parcialmente a premissa do Capítulo 8 (Figs. 8-13..8-15) de que o reuso operacional ortogonal em Service Mesh exige um contêiner sidecar por serviço — ao mesmo tempo que confirma fortemente o princípio mais profundo de separar preocupações operacionais ortogonais do código de domínio.
- **Ação prática:** Mantenha o limite de acoplamento ortogonal do Capítulo 8 para mTLS, logging, tracing e circuit breaking, mas adote Cilium eBPF ou Istio Ambient Mode sem sidecars no Kubernetes em vez de pagar o custo O(N) de memória e upgrades por pod.
