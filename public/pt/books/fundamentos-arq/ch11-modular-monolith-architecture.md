# FSA2 Capítulo 11: Estilo de Arquitetura Monólito Modular

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 268–287 (PDF 268–287)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch11-modular-monolith-architecture
- **Verificação:** 10/10 (2027-01-01) · Ledger 28/28 extracted

> **Resumo direto:** Adicionado na 2ª Edição diante da ampla adoção de DDD e particionamento por domínio, o Monólito Modular é implantado como unidade monolítica única (WAR, EAR, assembly .NET; quantum = 1) cujo código é organizado em torno de domínios/módulos de negócio (`com.app.<domínio>`) em vez de camadas técnicas. Os módulos seguem estrutura Monolítica em um repositório (simples, exigindo governança rígida contra Grande Bola de Lama) ou Modular em artefatos JAR/DLL reunidos na implantação (limites mais limpos, risco de JAR/DLL Hell se houver muita conversa), comunicando-se por Peer-to-Peer ou Mediador, governados por testes automatizados (ArchUnit, ArchUnitNet, NetArchTest, PyTestArch, TSArch) e ilustrados ponta a ponta no sistema EasyMeals.

## §11.1 · Topologia do Monólito Modular e Opções Estruturais: Monolítica vs. Modular (pp. 268–272)

> **Ideia simples:** Adicionado como capítulo inédito na 2ª Edição, o Monólito Modular é implantado como artefato único (WAR, EAR, assembly .NET) cujo terceiro nó do namespace é um domínio (`com.app.customer.profile`) e não uma camada técnica (`com.app.presentation.customer.profile`). As equipes escolhem entre Estrutura Monolítica (um repositório dividido por diretórios de topo — mais simples, melhor quando módulos interagem, exige governança rigorosa) e Estrutura Modular (artefatos JAR/DLL independentes reunidos no deploy — limites mais limpos e repositórios separados, perde eficiência quando módulos conversam muito).

Incluído na **2ª Edição** devido à ampla adoção de DDD e particionamento de domínio desde 2020 (p. 268), o **Monólito Modular** tem como forma isomórfica uma **única unidade de implantação** (WAR/EAR em Java, assembly único em .NET) com funcionalidade agrupada por **área de domínio** (**Figura 11-1**, p. 269). Compare os namespaces diretamente com a Arquitetura em Camadas: Camadas coloca a preocupação técnica no terceiro nó (`com.app.presentation.customer.profile`), enquanto o Monólito Modular coloca o **domínio** no terceiro nó (`com.app.customer.profile`), podendo subdividir tecnicamente *depois* do domínio (`com.app.customer.profile.presentation`, `com.app.customer.profile.business`).

Domínios (ou subdomínios) chamam-se **módulos**, organizados em **duas opções estruturais** (pp. 269–272): **1. Estrutura Monolítica (Figura 11-2, pp. 270–271):** Todos os módulos residem em um **único repositório** delimitados por diretórios/namespaces de alto nível (`com.orderentry.orderplacement`, `inventorymanagement`, `paymentprocessing`, `notification`, `fulfillment`, `shipping`). É a opção mais simples para manter, testar e implantar, lidando bem com comunicação entre módulos — mas sua conveniência facilita reuso excessivo e comunicação descontrolada, degradando o sistema em **Grande Bola de Lama** sem governança rigorosa.

**2. Estrutura Modular (Figura 11-3, pp. 271–272):** Cada módulo é empacotado como **artefato autônomo independente** (ex.: `order_placement.jar`, `payment.jar`, `shipping.jar`, ou DLLs .NET) — muitas vezes no repositório dedicado de cada equipe — e reunido em uma única unidade na implantação. Produz limites mais limpos, coíbe reuso acidental e brilha em sistemas maiores cujos módulos são independentes, **mas perde eficácia quando módulos dependentes precisam se comunicar muito** (caso em que a Estrutura Monolítica é superior).

### Princípio: Coloque o Domínio Primeiro no Namespace e Escolha Empacotamento Conforme o Acoplamento entre Módulos
- **Regra:** Estruture namespaces como `<org>.<app>.<domínio>` (aninhando subcamadas técnicas dentro do domínio só quando necessário); comece com Estrutura Monolítica + governança no CI, passando para artefatos JAR/DLL apenas quando times precisarem de repositórios independentes para domínios autônomos.
- **Por que vale:** Colocar o domínio no topo localiza mudanças de negócio em uma pasta, enquanto alinhar o empacotamento ao nível de conversa entre módulos evita tanto a Grande Bola de Lama quanto o JAR/DLL Hell.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Explica que o Capítulo 11 foi adicionado na 2ª Edição devido à forte adoção de DDD e particionamento de domínio desde 2020 (p. 268).
- Contrasta Camadas (`com.app.presentation.customer.profile`) vs. Monólito Modular (`com.app.customer.profile` e subpacotes opcionais `.presentation`/`.business`) na Figura 11-1 (pp. 268–269).
- Compara Estrutura Monolítica (Figura 11-2, repositório único, 6 namespaces `com.orderentry.*`, mais simples mas exige governança contra Grande Bola de Lama) vs. Estrutura Modular (Figura 11-3, JARs/DLLs independentes reunidos na implantação, limites mais limpos, perde eficácia quando módulos conversam muito) (pp. 269–272).

**Inferência:**
- JPMS em Java (`module-info.java`), Spring Modulith, projetos multi-módulo Gradle e referências de projeto TypeScript entregam encapsulamento em tempo de compilação dentro de um único monorepo.
- Começar com Estrutura Monolítica aplicando fronteiras estritas desde a semana 1 torna futura extração para JAR ou serviço separado quase indolor.

*O comparativo de empacotamento Monolítico vs. Modular abaixo é um exemplo criado ilustrando a escolha estrutural em um app de comércio com 4 módulos.*

### Exemplo Prático (Criado): Escolhendo Estrutura Monolítica vs. Modular para um App de Comércio com 4 Domínios
- **Cenário:** Uma engenharia de 12 pessoas constrói `OrderPlacement`, `Inventory`, `Payments` e `TaxCompliance`. `OrderPlacement` conversa bastante com `Inventory` e `Payments`, enquanto `TaxCompliance` é mantido por um time especialista separado.
- **Implementação:** Use Estrutura Monolítica para os módulos centrais que interagem (protegidos por ArchUnit) e empacote `TaxCompliance` como JAR Modular se o time especialista precisar de repositório próprio.

```text
Monolithic Structure (1 repo, fast cross-module refactoring + ArchUnit CI rules):
  com.shop.orderplacement.{api,business,persistence}
  com.shop.inventory.{api,business,persistence}
  com.shop.payments.{api,business,persistence}

Modular Structure option (independent repo -> versioned artifact assembled into WAR):
  tax-compliance-2.4.jar (zero compile-time cycle with orderplacement)
```

- **Resultado:** Os times centrais evitam JAR Hell nos fluxos de pedido enquanto mantêm fronteiras de domínio limpas garantidas em cada build.

### Como Aplicar
1. Nomeie pacotes de topo pelos domínios de negócio (`com.app.<domínio>`) — nunca por camadas técnicas.
2. Aninhe subpastas técnicas (`.presentation`, `.business`, `.persistence`) dentro de um domínio apenas quando a complexidade interna justificar.
3. Use Estrutura Monolítica (repositório único) com testes automáticos de fronteira por padrão; adote Estrutura Modular (JAR/DLL) apenas para módulos altamente independentes de times distintos.
4. Reavalie fronteiras de módulos sempre que referências cruzadas crescerem.
- **Onde usar:** Projetos novos, projetos DDD, equipes alinhadas ao domínio e ponto de partida antes de avaliar se serviços distribuídos serão necessários.
- **Quando NÃO usar:** Evite Estrutura Modular (JARs/DLLs separados) quando módulos tiverem dependências mútuas densas — senão JARs de interface rapidamente viram JAR/DLL Hell.
- **Verificação:** O terceiro nível de namespace/pasta do seu repositório nomeia domínios de negócio em vez de `presentation`/`service`/`persistence`?

### Trade-Offs e Erros Comuns
- **Estrutura Monolítica (diretórios em 1 repo) vs. Estrutura Modular (artefatos JAR/DLL separados)** Estrutura Monolítica é mais simples para testar, refatorar e implantar e lida bem com chamadas entre módulos, mas depende fortemente de governança no CI contra Grande Bola de Lama; Estrutura Modular garante encapsulamento físico e repositórios separados, mas sofre atrito de compilação e JAR/DLL Hell com módulos muito dependentes.
- [Erro comum] Usar Estrutura Monolítica sem testes automáticos de fronteira, permitindo imports arbitrários que recriam uma Grande Bola de Lama.
- [Erro comum] Forçar módulos fortemente interdependentes em repositórios JAR/DLL separados, criando JAR Hell / DLL Hell.
- [Erro comum] Chamar um repositório em camadas `com.app.presentation.*` de 'monólito modular' sem particionar de fato por domínio.

### Links
- [contrasts-with] **layered-architecture/sec-10-1-topology-and-physical-variants**: A Arquitetura em Camadas (Capítulo 10) coloca o papel técnico (`presentation`) no nó superior, enquanto o Capítulo 11 coloca o domínio de negócio (`customer.profile`) primeiro.
- [implements] **architecture-styles-foundations/sec-9-2-top-level-partitioning**: O Capítulo 9 apresentou o Monólito Modular de Simon Brown como principal exemplo monolítico de particionamento de domínio; o Capítulo 11 detalha toda sua engenharia.

- **Termos de busca:** modular monolith single deployment unit WAR EAR assembly domain partitioned namespace monolithic structure modular structure JAR DLL JAR Hell DLL Hell monólito modular estrutura monolítica estrutura modular

---

## §11.2 · Comunicação entre Módulos (Peer-to-Peer vs. Mediador), Dados, Nuvem e Riscos Comuns (pp. 272–276)

> **Ideia simples:** Comunicação entre módulos nunca é desejável no Monólito Modular, mas frequentemente necessária — escolhendo entre Peer-to-Peer (chamada direta de classes; arrisca Grande Bola de Lama em repo único ou JAR/DLL Hell em artefatos modulares) e Mediador (camada orquestradora que desacopla módulos entre si, acoplando cada um ao mediador). Os dados costumam usar um banco único (ou bancos contextuais por módulo), o provisionamento elástico na nuvem não aproveita bem o monólito, e quatro sinais claros indicam quando o monólito ficou 'grande demais'.

**Comunicação entre Módulos (Seção 11.2.3, pp. 272–274):** Embora idealmente autônomos, módulos em fluxos como pedidos precisam colaborar (`OrderPlacement` → `InventoryManagement` e `PaymentProcessing`). Há dois padrões: **1. Abordagem Peer-to-Peer (Figura 11-4, pp. 272–273):** Uma classe de um módulo instancia e chama diretamente outra. Na Estrutura Monolítica, essa facilidade convida imports livres rumo à **Grande Bola de Lama**. Na Estrutura Modular (JARs/DLLs), chamadas diretas criam **dependências em tempo de compilação** exigindo um JAR/DLL separado de interfaces compartilhadas; excesso de chamadas gera **DLL Hell** ou **JAR Hell**. **2. Abordagem do Mediador (Figura 11-5, pp. 273–274):** Um **Mediador** orquestrador recebe requisições e delega aos módulos apropriados. Os módulos ficam independentes entre si — embora o acoplamento não desapareça (cada módulo acopla-se ao Mediador, e apenas o Mediador precisa de interfaces/APIs para invocar os módulos).

**Topologias de Dados e Nuvem (Seções 11.3–11.4, pp. 274–275):** Em geral usa-se uma **única base monolítica** (dados compartilhados reduzem comunicação entre módulos), mas módulos independentes podem manter **bancos próprios contextuais** mesmo em implantação monolítica (**Figura 11-6**, p. 274). Na **Nuvem** (pp. 274–275), monólitos modulares aproveitam mal o provisionamento sob demanda, embora sistemas menores utilizem bem serviços gerenciados de **armazenamento de arquivos, bancos de dados e mensageria**.

**Riscos Comuns (Seção 11.5, pp. 275–276):** Três riscos principais ameaçam o Monólito Modular: (1) **Crescer demais** — monólitos não são ruins por si, mas falham quando ficam gigantes; os autores listam **quatro sinais de alerta**: **(a) alterações demoram demais, (b) mudar uma área quebra outras inesperadamente, (c) membros da equipe se atrapalham ao aplicar mudanças e (d) o sistema demora demais para inicializar**. (2) **Exagerar na reutilização de código** — compartilhamento excessivo apaga fronteiras e gera um **monólito não estruturado** impossível de desembaraçar. (3) **Comunicação excessiva entre módulos** — forte indício de **domínios mal definidos** que precisam ser redesenhados.

### Princípio: Minimize Conversa entre Módulos e Trate Tráfego Cruzado Excessivo como Cheiro de Domínio Mal Definido
- **Regra:** Desacople fluxos multimódulos com um Mediador (ou fachadas explícitas), prefira pequena duplicação a bibliotecas compartilhadas que borram fronteiras e monitore continuamente os quatro sinais de 'monólito grande demais'.
- **Por que vale:** Acoplamento pesado entre módulos destrói a principal vantagem do monólito modular sobre Camadas — transformando fronteiras limpas em monólito sem estrutura ou JAR Hell.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Contrasta chamadas Peer-to-Peer (Figura 11-4, arriscando Grande Bola de Lama em repo único ou JAR/DLL Hell em estrutura modular) com o Mediador orquestrador (Figura 11-5, mantendo módulos independentes entre si enquanto acoplados ao mediador) (pp. 272–274).
- Ilustra banco monolítico único vs. bancos contextuais por módulo (Figura 11-6, p. 274) e aponta baixo encaixe para provisionamento elástico na nuvem, apesar do uso de storage, banco e mensageria gerenciados (pp. 274–275).
- Lista os quatro sinais de que o monólito cresceu demais (mudanças lentas, quebras inesperadas noutras áreas, conflitos entre membros do time, startup lento), além de reuso excessivo (monólito não estruturado) e comunicação excessiva indicando domínios mal definidos (pp. 275–276).

**Inferência:**
- Combinar banco físico único com separação lógica por schemas (ex.: schemas PostgreSQL `order_placement.*`, `inventory.*`) entrega a simplicidade da Figura 11-6 esquerda preservando futura separação física.
- Despachantes de eventos em memória (como `ApplicationEventPublisher` no Spring ou MediatR em .NET) implementam o padrão Mediador da Figura 11-5 de forma enxuta.

*O trecho `OrderWorkflowMediator` em memória abaixo é um exemplo criado ilustrando o padrão Mediador da Figura 11-5.*

### Exemplo Prático (Criado): Substituindo Imports Peer-to-Peer por um Mediador em Memória
- **Cenário:** `OrderPlacement`, `InventoryManagement` e `PaymentProcessing` importam-se mutuamente em ciclos sempre que o checkout executa.
- **Implementação:** Introduza um `CheckoutMediator` em memória que orquestra o fluxo para que nenhum dos três módulos de domínio referencie os demais.

```text
// Peer-to-Peer (coupled): OrderPlacement -> InventoryManagement & PaymentProcessing
// Mediator (decoupled modules; only Mediator depends on module APIs):
export class CheckoutMediator {
  constructor(orders, inventory, payments) { this.orders = orders; this.inventory = inventory; this.payments = payments; }
  submitOrder(cmd) {
    const order = this.orders.create(cmd);
    this.inventory.reserve(order.items);
    this.payments.charge(order.id, order.total);
    return order;
  }
}
```

- **Resultado:** Dependências diretas módulo-para-módulo caem a zero; cada módulo compila e testa isoladamente sem gerar JAR Hell.

### Como Aplicar
1. Audite imports diretos entre módulos; mantenha Peer-to-Peer mínimo ou roteie orquestrações multimódulos por um Mediador.
2. Adote banco único por padrão, usando bancos contextuais separados apenas quando módulos independentes justificarem (Figura 11-6).
3. Prefira pequena duplicação local a bibliotecas 'common-domain' gigantes que borram fronteiras de módulos.
4. Acompanhe trimestralmente os quatro sinais de 'monólito grande demais' (mudanças lentas, quebras cruzadas, conflitos de merge, startup lento).
- **Onde usar:** Monólitos modulares em crescimento coordenando 3+ módulos ou avaliando quando migrar para Baseada em Serviços ou Microsserviços.
- **Quando NÃO usar:** Não deixe o próprio Mediador virar uma classe-deus com toda regra de negócio — mantenha regras dentro dos módulos e restrinja o Mediador à delegação.
- **Verificação:** Quando dois módulos se comunicam demais, você questionou se a fronteira de domínio foi traçada no lugar errado em vez de apenas criar mais interfaces?

### Trade-Offs e Erros Comuns
- **Chamadas diretas Peer-to-Peer vs. Orquestração via Mediador** Peer-to-Peer não adiciona camada extra e tem latência mínima, mas facilita Grande Bola de Lama (ou JAR/DLL Hell); Mediador isola os módulos entre si ao custo de acoplar todos ao Mediador e adicionar indireção.
- [Erro comum] JAR Hell / DLL Hell por excesso de chamadas peer-to-peer entre artefatos modulares compilados separadamente.
- [Erro comum] Reutilizar código de domínio em excesso entre módulos até as fronteiras se dissolverem em um monólito não estruturado.
- [Erro comum] Ignorar os quatro sinais de 'grande demais' até que o tempo de startup e de mudança paralisem as entregas.

### Links
- [applies] **component-based-thinking/sec-8-4-component-coupling-and-law-of-demeter**: A Lei de Deméter e o acoplamento estático CA/CE do Capítulo 8 fundamentam diretamente por que dependências peer-to-peer entre módulos precisam ser limitadas ou mediadas aqui.
- [migrates-to] **service-based-architecture/sec-14-1-topology-and-variants**: Quando um Monólito Modular atinge os quatro sinais de 'grande demais', seus módulos particionados por domínio mapeiam-se quase 1-para-1 para os serviços de domínio do Capítulo 14.

- **Termos de busca:** peer-to-peer mediator orchestrator JAR Hell DLL Hell monolithic database per-module database cloud file storage messaging warning signs too large unstructured monolith over reuse mediador monólito não estruturado

---

## §11.3 · Governança Automatizada de Módulos (Ex 11-1..11-4), Topologias de Equipe, Avaliações 2e e Quando Usar/Evitar (pp. 276–283)

> **Ideia simples:** Monólitos Modulares permanecem saudáveis apenas com funções de aptidão automatizadas em quatro padrões de governança (Exemplos 11-1 a 11-4) usando ArchUnit (Java), ArchUnitNet/NetArchTest (.NET), PyTestArch (Python) ou TSArch (TypeScript/JS): validar namespaces permitidos, validar módulo isolado, limitar total de dependências entrada+saída por módulo (ex.: <=5) e proibir acessos específicos entre módulos. Combinam com times multifuncionais por domínio e recebem Custo $, Simplicidade 5★, Modularidade/Manutenibilidade/Testabilidade/Implantabilidade/Evoluibilidade todas 2★, Responsividade 3★ e Escalabilidade/Elasticidade/Tolerância a Falhas 1★.

**Governança (Seção 11.6, pp. 276–279):** Como módulos materializam-se em diretórios/namespaces, arquitetos aplicam verificações com **ArchUnit (Java), ArchUnitNet e NetArchTest (.NET), PyTestArch (Python) e TSArch (TypeScript/JavaScript)** em **quatro controles automatizados**: (1) **Exemplo 11-1 (pp. 276–277):** Garantir que todo namespace comece por um dos módulos aprovados em `module_list` (`com.orderentry.orderplacement` etc.), alertando se surgir pasta não autorizada. (2) **Exemplo 11-2 (p. 277):** Na Estrutura Modular (repositórios separados), validar cada repositório individualmente sob seu prefixo único (`com.orderentry.inventorymanagement`). (3) **Exemplo 11-3 (p. 278):** Limitar o acoplamento total por módulo (`total_count = incoming_count + outgoing_count > 5`). (4) **Exemplo 11-4 (pp. 278–279):** Proibir dependências específicas entre módulos no ArchUnit (`noClasses().that().resideInAPackage("..com.orderentry.orderplacement..").should().accessClassesThat().resideInAPackage("..com.orderentry.shipping..").check(myClasses)`).

**Topologias de Equipe (Seção 11.7, pp. 279–280):** Por ser **particionado por domínio**, funciona melhor com **equipes multifuncionais alinhadas ao domínio** atuando ponta a ponta da UI ao banco; **equipes tecnicamente separadas** (UI, backend, DBA) sofrem com alta coordenação. Nos quatro tipos de Skelton e Pais: *Alinhadas ao Fluxo* encaixam-se naturalmente; *Capacitadoras* experimentam adicionando novos módulos com mínimo impacto; *Subsistemas Complicados* assumem módulos especializados como `PaymentProcessing`; e *Plataforma* aproveita a modularidade para APIs e ferramentas comuns.

**Avaliações da 2ª Edição (Seção 11.8, Figura 11-7, pp. 280–282):** Custo Global = **`$`**; Estrutural: Particionamento = **`Domínio`**, Quanta = **`1`**, Simplicidade = **`★★★★★` (5★)**, Modularidade = **`★★` (2★)**; Engenharia: Manutenibilidade = **`★★` (2★)**, Testabilidade = **`★★` (2★)**, Implantabilidade = **`★★` (2★)**, Evoluibilidade = **`★★` (2★)**; Operacional: Responsividade = **`★★★` (3★)**, Escalabilidade = **`★` (1★)**, Elasticidade = **`★` (1★)**, Tolerância a Falhas = **`★` (1★)** (OOM derruba tudo, MTTR em minutos). Note o ganho exato sobre Camadas (Cap. 10): Modularidade, Manutenibilidade, Implantabilidade e Evoluibilidade sobem de 1★ para **2★**! Contudo, Implantabilidade e Testabilidade seguem limitadas a **2★** pela baixa frequência de implantação, maior risco/cerimônia de deploy e escopo de regressão completo sobre a unidade monolítica única (pp. 280–281).

**Quando Usar / Evitar (Seções 11.8.1–11.8.2, pp. 282–283):** **Use** com prazo/orçamento apertados, como **ponto de partida greenfield** antes de evoluir para Baseada em Serviços (Cap. 14) ou Microsserviços (Cap. 18), com equipes multifuncionais / DDD e mudanças orientadas ao domínio (ex.: adicionar datas de expiração a itens da lista de desejos). **Evite** quando altas **'-ilidades' operacionais** (escalabilidade, elasticidade, disponibilidade, tolerância a falhas, desempenho) forem críticas, OU quando a maioria das mudanças for **tecnicamente orientada** (trocas contínuas de tecnologia de UI ou banco em todos os módulos — onde **Arquitetura em Camadas, Cap. 10**, é muito superior!).

### Princípio: Imponha Fronteiras de Módulos Automaticamente e Use o Monólito Modular como Degrau Inicial
- **Regra:** Automatize os três eixos de governança no CI (raízes aprovadas de módulos, limite máximo de acoplamento e bloqueio de pares proibidos), alinhe com times multifuncionais de domínio e inicie sistemas greenfield aqui antes de pagar custos distribuídos.
- **Por que vale:** A governança automatizada preserva a modularidade e evoluibilidade 2★ do Monólito Modular, tornando direta uma migração futura para Baseada em Serviços ou Microsserviços se a escala operacional exigir.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Cita cinco ferramentas de governança automatizada: ArchUnit (Java), ArchUnitNet e NetArchTest (.NET), PyTestArch (Python) e TSArch (TypeScript/JavaScript) (p. 276).
- Fornece quatro listagens de código: Ex 11-1 (allowlist de namespaces de módulos), Ex 11-2 (validação por repositório na Estrutura Modular), Ex 11-3 (limite de acoplamento entrada+saída <=5 por módulo) e Ex 11-4 (ArchUnit proibindo OrderPlacement -> Shipping) (pp. 276–279).
- Contrasta times multifuncionais de domínio (ideais) vs. times técnicos em silo (encaixe ruim) nas 4 Topologias de Equipe (pp. 279–280) e apresenta a tabela exata na Figura 11-7 (p. 282).
- Recomenda Monólito Modular como degrau inicial antes de Baseada em Serviços/Microsserviços e alerta para evitá-lo quando mudanças forem majoritariamente técnicas (trocas de UI/DB -> Arquitetura em Camadas) ou quando '-ilidades' operacionais forem altas (pp. 282–283).

**Inferência:**
- Comparando Figura 11-7 com Figura 10-6: o Monólito Modular empata ou supera a Arquitetura em Camadas em TODA característica de engenharia quando as mudanças são de domínio, com a única ressalva de que trocas técnicas transversais (UI/DB) favorecem Camadas.
- Configurar o limiar de acoplamento do Exemplo 11-3 (ex.: 5) como catraca que só diminui impede erosão gradual das fronteiras ao longo dos anos.

*O teste de governança TSArch / Vitest abaixo é um exemplo criado traduzindo os Exemplos 11-1 e 11-4 para TypeScript.*

### Exemplo Prático (Criado): Aplicando Fronteiras de Monólito Modular em TypeScript com `tsarch`
- **Cenário:** Um monólito modular Node/TypeScript quer regras no CI espelhando os Exemplos 11-1 e 11-4: nenhuma pasta solta fora dos domínios aprovados e `orderplacement` proibido de importar `shipping`.
- **Implementação:** Adicione uma suíte rápida `tsarch` à execução padrão de testes Vitest/Jest.

```text
import { filesOfProject } from 'tsarch';

test('Ex 11-4 equivalent: orderplacement cannot depend on shipping', async () => {
  const rule = filesOfProject()
    .inFolder('src/modules/orderplacement')
    .shouldNot()
    .dependOnFiles()
    .inFolder('src/modules/shipping');
  await expect(rule).toPassAsync();
});
// Companion check (Ex 11-1): assert every folder under src/modules/ is in APPROVED_MODULES.
```

- **Resultado:** Pastas não autorizadas e imports cruzados proibidos falham no PR em <3 segundos antes da revisão humana.

### Como Aplicar
1. Escolha a biblioteca nativa de testes arquiteturais da stack (ArchUnit, ArchUnitNet/NetArchTest, PyTestArch, TSArch).
2. Implemente Ex 11-1 (allowlist de namespaces) ou Ex 11-2 (checagem por repositório na Estrutura Modular).
3. Implemente Ex 11-3 (limite de acoplamento entrada+saída por módulo) e Ex 11-4 (pares proibidos de módulos).
4. Alinhe squads em times multifuncionais de domínio em vez de silos de UI/backend/DBA.
5. Reavalie o estilo na Figura 11-7 se escalabilidade, elasticidade ou tolerância a falhas entrarem no Top 3.
- **Onde usar:** Toda base de Monólito Modular desde a sprint 1 e workshops comparando Camadas vs. Monólito Modular vs. Microsserviços.
- **Quando NÃO usar:** Evite Monólito Modular quando alta escala/tolerância a falhas operacional for obrigatória desde o lançamento ou quando trocas técnicas repetidas de UI/DB dominarem o roadmap.
- **Verificação:** Todas as três dimensões de governança — raízes aprovadas, limite de acoplamento e pares proibidos — rodam automaticamente em cada pull request?

### Trade-Offs e Erros Comuns
- **Mudanças orientadas ao domínio (Monólito Modular) vs. Mudanças técnicas (Arquitetura em Camadas)** O Monólito Modular eleva Modularidade, Manutenibilidade, Implantabilidade e Evoluibilidade para 2★ em mudanças de domínio, mas trocas técnicas globais de UI ou banco atingem todos os módulos (onde Camadas isola trocas técnicas em uma camada).
- [Erro comum] Implantar Monólito Modular em uma empresa dividida em silos técnicos (UI, backend, DBA) sem reorganizar times multifuncionais.
- [Erro comum] Esperar escalabilidade, elasticidade ou tolerância a falhas 4★ apenas porque o código é modular (continua sendo 1 quantum!).
- [Erro comum] Omitir funções de aptidão de namespace/acoplamento, deixando fronteiras de módulos corroerem invisivelmente.

### Links
- [extends] **measuring-and-governing-architecture-characteristics/sec-6-4-layer-governance-chaos-and-checklists**: A Seção 11.6 estende a governança ArchUnit/NetArchTest do Capítulo 6 para módulos de domínio, acrescentando ArchUnitNet, PyTestArch e TSArch além de limites de acoplamento.
- [contrasts-with] **layered-architecture/sec-10-4-governance-teams-ratings**: Comparar Figura 11-7 com Figura 10-6 evidencia o salto exato de 1★ → 2★ em engenharia do particionamento por domínio mantendo Custo ($) e Simplicidade (5★).

- **Termos de busca:** ArchUnit ArchUnitNet NetArchTest PyTestArch TSArch Example 11-1 11-2 11-3 11-4 total dependency count 5 cross-functional teams Figure 11-7 star ratings 2 stars stepping stone domain changes vs technical changes

---

## §11.4 · Estudo de Caso: EasyMeals Restaurante de Entrega Local (6 Módulos, 20 Componentes) (pp. 283–287)

> **Ideia simples:** EasyMeals — um pequeno restaurante local de entrega de jantares com baixa necessidade de escala e orçamento enxuto — ilustra um Monólito Modular completo na prática (Figura 11-8): duas UIs HTTP (Cliente e Equipe do Restaurante), seis módulos de domínio (`PlaceOrder`, `PaymentProcessing`, `PrepareOrder`, `Delivery`, `Recipes`, `IngredientsInventory` com componente de IA para previsão de vendas), 20 namespaces folha de componentes e um banco relacional único.

**EasyMeals** (pp. 283–287, **Figura 11-8**) é um pequeno restaurante de bairro baseado em entregas para trabalhadores ocupados pedirem jantar online com entrega em até uma hora. Baixa pressão de escala/responsividade somada a orçamento limitado faz do **Monólito Modular** a escolha ideal. Dois clientes HTTP distintos conectam-se a uma única unidade monolítica sobre um banco único: **Clientes** acessam `PlaceOrder` e `PaymentProcessing`, enquanto a **Equipe do Restaurante** acessa `PrepareOrder`, `Delivery`, `Recipes` e `IngredientsInventory`.

O estudo de caso demonstra concretamente como **cada módulo contém um ou mais componentes lógicos** (do Capítulo 8), mapeando todos os **6 módulos e 20 namespaces de componentes** (pp. 285–287): (1) **`com.easymeals.placeorder`** → `.menu`, `.shoppingcart`, `.customerdata`, `.paymentdata`, `.checkout`; (2) **`com.easymeals.payment`** → `.creditcard`, `.debitcard`, `.paypal` (facilitando adicionar pontos de fidelidade depois); (3) **`com.easymeals.prepareorder`** → `.displayorder`, `.ready`; (4) **`com.easymeals.delivery`** → `.assign`, `.issues` (ex.: cão agressivo no portão ou cliente ausente), `.complete`; (5) **`com.easymeals.recipes`** → `.view`, `.maintenance`; e (6) **`com.easymeals.inventory`** (`IngredientsInventory`, equipado com um **componente de IA de previsão** que estima vendas semanais para automatizar compras de ingredientes) → `.maintenance`, `.forecasting`, `.ordering`, `.suppliers`, `.invoices`.

### Princípio: Componha Cada Módulo de Domínio com Componentes Folha Coesos em uma Unidade Simples
- **Regra:** Estruture cada módulo de domínio como pacote-pai coeso contendo componentes folha discretos (`<org>.<app>.<módulo>.<componente>`), isolando até capacidades especializadas (como previsão de demanda por IA) no módulo dono até que a escala exija extração.
- **Por que vale:** Agrupar componentes dentro de módulos de domínio mantém correções e novos recursos (como adicionar pontos de fidelidade) localizados em uma pasta pequena preservando simplicidade e baixo custo ($).

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Apresenta o estudo de caso EasyMeals (Figura 11-8, pp. 283–287) com dois clientes HTTP (cliente e equipe do restaurante), seis módulos e um banco monolítico.
- Lista explicitamente todos os 6 namespaces de módulos e os 20 namespaces folha de componentes nas pp. 285–287, destacando extensibilidade para pontos de fidelidade em `payment`, registro de problemas na entrega (cão agressivo / cliente ausente) e componente de IA para previsão de vendas em `com.easymeals.inventory.forecasting`.

**Inferência:**
- Observe como `com.easymeals.inventory.forecasting` pode ser mantido por um especialista de Subsistema Complicado dentro do monólito hoje — e extraído depois para um serviço GPU em Python caso a EasyMeals vire rede nacional.
- Existem apenas três chamadas entre módulos na Figura 11-8 (`PlaceOrder → PaymentProcessing`, `PlaceOrder → PrepareOrder`, `PrepareOrder → Delivery`), mantendo o acoplamento bem abaixo do teto de 5 do Exemplo 11-3.

*O plano de extensão de pontos de fidelidade abaixo é um exemplo criado demonstrando como a organização de namespaces da EasyMeals localiza uma nova funcionalidade.*

### Exemplo Prático (Criado): Adicionando Pagamento por 'Pontos de Fidelidade' na EasyMeals em Um Módulo Isolado
- **Cenário:** A EasyMeals quer adicionar pontos de fidelidade junto a cartão de crédito, débito e PayPal sem arriscar regressões na cozinha, entrega ou estoque.
- **Implementação:** Adicione um novo componente folha `com.easymeals.payment.loyaltypoints` dentro de `PaymentProcessing` sem alterar nenhum outro módulo.

```text
com.easymeals.payment/
  ├── creditcard/
  ├── debitcard/
  ├── paypal/
  └── loyaltypoints/   <-- NEW component (zero edits to prepareorder, delivery, recipes, inventory)
// ArchUnit confirms: payment only invoked by placeorder; zero forbidden module imports.
```

- **Resultado:** A funcionalidade vai ao ar em dois dias com testes focados no módulo de pagamento e raio de impacto zero sobre cozinha e entregas.

### Como Aplicar
1. Mapeie personas (como Cliente vs. Equipe) para clientes UI separados mantendo módulos de domínio em uma unidade implantável.
2. Liste namespaces de módulos (`<org>.<app>.<módulo>`) e quebre cada módulo em componentes folha explícitos (`<módulo>.<componente>`).
3. Mantenha setas entre módulos unidirecionais e mínimas (como `PlaceOrder → PrepareOrder → Delivery`).
4. Aloque capacidades especializadas (como previsão de IA) dentro do módulo dono até que limites reais de escala justifiquem extração.
- **Onde usar:** Negócios locais/regionais de pequeno e médio porte, apps B2B/B2C multipersonas com orçamento enxuto e primeiras versões comerciais.
- **Quando NÃO usar:** Se a EasyMeals crescesse para 500 franquias nacionais com picos simultâneos e SLA zero-downtime na cozinha, extraia módulos críticos para Baseada em Serviços ou Microsserviços.
- **Verificação:** Cada módulo do seu monólito modular mapeia-se claramente a componentes folha explícitos com mínimas setas entre módulos como na Figura 11-8 da EasyMeals?

### Trade-Offs e Erros Comuns
- **Manter previsão de vendas por IA dentro de `IngredientsInventory` vs. implantar como microsserviço separado** Manter a previsão dentro do monólito elimina latência de rede, CI/CD extra e custo de nuvem ($) para um restaurante local, abrindo mão de escala independente de CPU/GPU de que a EasyMeals ainda não precisa.
- [Erro comum] Sobre-projetar um pequeno negócio local como a EasyMeals em 6 microsserviços distribuídos e 6 bancos em nuvem com orçamento limitado.
- [Erro comum] Jogar os 20 componentes da EasyMeals em pastas planas sem as 6 fronteiras de módulos de domínio.
- [Erro comum] Permitir que `Recipes` ou `Delivery` acessem diretamente detalhes internos de `PaymentProcessing`.

### Links
- [exemplifies] **component-based-thinking/sec-8-1-logical-components-and-logical-vs-physical**: Os 20 namespaces folha da EasyMeals exemplificam diretamente a regra do Capítulo 8 de que diretórios folha representam componentes lógicos sob módulos de domínio.

- **Termos de busca:** EasyMeals restaurant case study Figure 11-8 placeorder payment prepareorder delivery recipes inventory AI forecasting loyalty points aggressive dog 20 namespaces estudo de caso EasyMeals

---

## Todas as 8 Figuras Inspecionadas (Redesenhos Originais)

### Figure 11-1 (p. 269, PDF 269) — Topologia do Monólito Modular: Funcionalidade Agrupada por Área de Domínio
- **O que mostra:** Um único bloco monolítico 3D de implantação contendo uma grade 3×3 de nove Módulos de domínio, representando um único artefato particionado internamente por domínio de negócio.
- **Como ler:** Compare o envoltório externo (unidade implantável única = 1 quantum) com a grade interna (módulos de domínio em vez de camadas técnicas horizontais).
- **Insight:** O Monólito Modular combina simplicidade de implantação única com namespaces orientados a domínio (`com.app.<domínio>`).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-1.svg

```text
  +--------------------------------+
  | [Module]  [Module]  [Module]   |
  | [Module]  [Module]  [Module]   |  Single deployable unit
  | [Module]  [Module]  [Module]   |  (Domain-partitioned)
  +--------------------------------+
```

### Figure 11-2 (p. 270, PDF 270) — Opção de Estrutura Monolítica (Repositório Único e Namespaces)
- **O que mostra:** Uma única base de código implantável contendo seis módulos — Order placement, Inventory management, Order fulfillment, Payment processing, Customer notification e Shipping — delimitados por namespaces de topo (`com.orderentry.*`).
- **Como ler:** Observe as chamadas de namespace apontando diretamente para blocos de diretórios dentro de um único repositório.
- **Insight:** A Estrutura Monolítica é a mais simples de construir, testar e implantar, mas exige governança automatizada no CI para evitar erosão em Grande Bola de Lama.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-2.svg

```text
  com.orderentry.placement -> [Order placement] [Inventory mgmt] [Fulfillment]
  com.orderentry.payment   -> [Payment proc.  ] [Notification  ] [Shipping   ] <- .shipping
```

### Figure 11-3 (p. 271, PDF 271) — Opção de Estrutura Modular Usando Artefatos JAR / DLL Independentes
- **O que mostra:** Dez artefatos JAR autônomos (`order_placement.jar`, `payment.jar`, `shipping.jar` etc.) reunidos em uma única unidade monolítica na implantação.
- **Como ler:** Cada JAR/DLL interno pode viver no repositório próprio da equipe com isolamento em tempo de compilação antes da montagem final.
- **Insight:** A Estrutura Modular reforça limites em domínios independentes, mas sofre atrito de compilação e JAR/DLL Hell quando módulos conversam muito.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-3.svg

```text
  order_placement.jar -> [JAR] [JAR] [JAR] [JAR] [JAR]
  payment.jar         -> [JAR] [JAR] [JAR] [JAR] [JAR] <- shipping.jar
```

### Figure 11-4 (p. 272, PDF 272) — Comunicação Peer-to-Peer entre Módulos
- **O que mostra:** Dentro de uma unidade única, Order placement chama diretamente Inventory management e Payment processing por instanciação e invocação direta de classes.
- **Como ler:** Siga as setas sólidas saindo de Order placement: chamadas em memória convenientes, mas cada seta cria acoplamento direto entre módulos.
- **Insight:** Chamadas diretas peer-to-peer convidam à Grande Bola de Lama em repositórios monolíticos e a JAR/DLL Hell em artefatos modulares.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-4.svg

```text
                     +--> [Inventory management]
  [Order placement] -+
                     +--> [Payment processing]
```

### Figure 11-5 (p. 273, PDF 273) — Abordagem do Mediador Desacoplando a Comunicação entre Módulos
- **O que mostra:** Um componente Mediador central dentro do monólito despachando chamadas para Order placement, Payment processing e Inventory management de modo que nenhum módulo chame outro diretamente.
- **Como ler:** Observe ausência de setas horizontais entre os três módulos de domínio; toda orquestração passa pelo Mediador.
- **Insight:** O Mediador não elimina todo acoplamento — ele transfere o acoplamento para si mantendo os módulos de domínio mutuamente independentes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-5.svg

```text
                 [    Mediator    ]
                 /       |        \
                v        v         v
  [Order placement]  [Payment]  [Inventory]
```

### Figure 11-6 (p. 274, PDF 274) — Topologias de Dados do Monólito Modular: Banco Único vs. Bancos por Módulo
- **O que mostra:** Dois monólitos de 9 módulos lado a lado: à esquerda conectado a um único Banco monolítico compartilhado; à direita mostrando módulos independentes conectados a Bancos contextuais próprios.
- **Como ler:** Compare esquerda (menos chamadas entre módulos via dados compartilhados) com direita (isolamento contextual mais forte mesmo em uma unidade implantável).
- **Insight:** Monólitos Modulares usam banco único por padrão, mas suportam bancos contextuais por módulo quando módulos independentes justificam.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-6.svg

```text
  [9 Modules] --> (Single DB)   |   [9 Modules] --> (DB1) (DB2) (DB3) (DB4)
```

### Figure 11-7 (p. 282, PDF 282) — Classificações por Estrelas do Monólito Modular (2ª Edição)
- **O que mostra:** Notas exatas da 2ª Edição: Custo ($), Particionamento Domínio, 1 quantum, Simplicidade (5★), Modularidade (2★), Manutenibilidade (2★), Testabilidade (2★), Implantabilidade (2★), Evoluibilidade (2★), Responsividade (3★), Escalabilidade (1★), Elasticidade (1★), Tolerância a falhas (1★).
- **Como ler:** Compare com Arquitetura em Camadas (Figura 10-6): Modularidade, Manutenibilidade, Implantabilidade e Evoluibilidade ganham +1 estrela (2★) com o mesmo custo $ e simplicidade 5★.
- **Insight:** O Monólito Modular melhora a engenharia frente a Camadas, mas ainda compartilha o teto 1★ de todo monólito em Escalabilidade, Elasticidade e Tolerância a Falhas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-7.svg

```text
  Cost: $ | Partition: Domain | Quanta: 1
  Simplicity: ***** (5) | Responsiveness: *** (3)
  Modularity / Maintainability / Testability / Deployability / Evolvability: ** (2)
  Scalability / Elasticity / Fault tolerance: * (1)
```

### Figure 11-8 (p. 284, PDF 284) — Sistema de Restaurante EasyMeals em Monólito Modular
- **O que mostra:** Dois clientes HTTP (cliente e equipe do restaurante) acessando um monólito modular contendo Place order, Payment processing (zona cliente) e Prepare order, Delivery, Recipes, Ingredients inventory (zona equipe), apoiados por um único Banco.
- **Como ler:** Siga o fluxo da esquerda para a direita: Cliente → Place order → Payment processing e Prepare order → Delivery; Equipe gerencia Recipes e Ingredients inventory com IA.
- **Insight:** Seis módulos de domínio claros abrigando 20 componentes folha entregam manutenção limpa a custo mínimo ($) para um negócio local.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-8.svg

```text
  [HTTP customer]              [HTTP staff]
         |                          |
  +------|------+    +--------------|---------------+
  | [PlaceOrder]|--->| [PrepareOrder]   [Recipes]   |
  |      v      |    |       v                      |
  | [Payment   ]|    | [Delivery    ]  [Inventory]  |
  +-------------+    +------------------------------+
                         v
                    ( Database )
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [CONFIRMS] Spring Modulith 2.0 GA (Nov 2025): Verificação de Módulos no Startup, Migrações Flyway por Módulo e Publicação de Eventos Renovada (2025-11-24)
- **Fonte primária:** https://github.com/spring-projects/spring-modulith/releases (Oliver Drotbohm & Spring Modulith Team (Broadcom / Spring) · Spring Modulith Official Releases (GitHub / spring.io))
- **O que mudou:** Após a inclusão do capítulo dedicado ao Monólito Modular na 2ª edição em março de 2025, o Spring Modulith 2.0 GA (sobre Spring Boot 4 e Spring Framework 7) operacionalizou a governança de monólitos modulares de fábrica — trazendo verificação estrutural de módulos no startup, migrações Flyway específicas por módulo, registro transacional de eventos renovado (JDBC/JPA/MongoDB/Neo4j) e documentação automática de módulos.
- **Relação com o Cap. 5:** Confirma fortemente a tese do Capítulo 11 de que o Monólito Modular amadureceu como ponto de partida greenfield de primeira classe e atualiza a Seção 11.6 mostrando frameworks embutindo verificação de módulos e migrações por módulo diretamente no build e no startup.
- **Ação prática:** Em stacks JVM, prefira suporte nativo de framework para monólito modular (como Spring Modulith) a documentos manuais de convenção para manter fronteiras, eventos transacionais e migrações Flyway por módulo verificáveis desde a Sprint 1.
