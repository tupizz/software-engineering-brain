# FSA2 Capítulo 21: Decisões de Arquitetura

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 641–666 (PDF 641–666)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch21-architecture-decisions
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 26/26 extracted

> **Resumo direto:** A Parte III abre definindo decisões de arquitetura como responsabilidade central do arquiteto: orientar equipes de desenvolvimento às escolhas técnicas corretas com evidências, justificativa técnica e de negócio, documentação concisa e comunicação direcionada. Superar a cadeia progressiva de antipadrões (Cobrindo Seus Ativos -> Dia da Marmota -> Arquitetura Orientada a E-mail) exige filtrar o escopo pelas cinco áreas arquitetonicamente significativas de Michael Nygard, redigir ADRs concisos de 1–2 páginas e 7 seções (adicionando Conformidade com funções de aptidão e Notas às cinco seções de Nygard), centralizar o armazenamento por escopo fora dos repositórios individuais de apps, aplicar ADRs em documentação, normas e sistemas existentes e restringir IA Generativa/LLMs a listar trade-offs esquecidos em vez de tomar decisões probabilísticas.

## §21.1–21.2 · Antipadrões de Decisão de Arquitetura e Significância Arquitetural (pp. 641–647)

> **Ideia simples:** Maus hábitos ao tomar decisões falham em cadeia progressiva: o medo faz você adiar (Cobrindo Seus Ativos); quando você decide, omitir o 'porquê' de negócio faz o time rediscutir para sempre (Dia da Marmota); quando você justifica, colocar a decisão no corpo de e-mails faz as pessoas perderem ou ignorarem o que foi decidido (Arquitetura Orientada a E-mail). Filtrar o escopo pelas cinco áreas 'arquitetonicamente significativas' de Michael Nygard garante governança sobre estrutura e tecnologias que afetam características sem microgerenciar código trivial.

**Decisões de Arquitetura e a Cadeia Progressiva de Antipadrões** (pp. 641–642): Tomar decisões de arquitetura — abrangendo estrutura e escolhas de tecnologia que impactam características arquiteturais — orienta equipes de desenvolvimento por meio de quatro deveres: reunir informações relevantes suficientes, justificar, documentar e comunicar às partes interessadas certas. Citando a definição de antipadrão de **Andrew Koenig** (*'algo que parece uma boa ideia quando você começa, mas leva a problemas'*) e uma definição alternativa (*'processo repetitivo que produz resultados negativos'*), Richards e Ford mostram um fluxo progressivo: superar **Cobrindo Seus Ativos** leva ao **Dia da Marmota**, e superar este leva à **Arquitetura Orientada a E-mail** — decisões eficazes exigem superar todos os três.

**1. Antipadrão Cobrindo Seus Ativos** (**Figura 21-1**, pp. 642–643): Evitar ou adiar decisões por medo de errar. Dois remédios: (a) esperar até o **Último Momento Responsável** — quando há informação suficiente sem atrasar times nem cair na **Paralisia da Análise** — marcado graficamente onde a curva sólida ascendente de **Custo** cruza e ultrapassa a curva pontilhada descendente de **Risco**; e (b) **colaborar estreitamente com as equipes de desenvolvimento** para validar viabilidade e ajustar rápido. Exemplo do livro (p. 643): arquiteto define cache replicado em memória somente leitura com cópia primária no serviço `Catalog` para dados de referência de produtos (descrição, peso, dimensões); devs descobrem que a escala excede a memória em processo e a colaboração permite corrigir rapidamente.

**2. Antipadrão Dia da Marmota** (pp. 643–644): Inspirado no filme de 1993 com Bill Murray (revivendo 2 de fevereiro sem fim), ocorre quando pessoas rediscutem uma decisão repetidamente por falta de justificativa — sobretudo por omitir **justificativa de negócio** junto da técnica. Exemplo: dividir um monólito em serviços (técnica: desacoplamento funcional, menor uso de VM, manutenção/deploy independentes; negócio: entrega mais rápida / time to market ou menor custo de desenvolvimento e lançamento). Valor de negócio serve como teste decisivo para validar se a decisão sequer deve existir. As **quatro justificativas de negócio mais comuns** são: **(1) custo, (2) tempo de lançamento no mercado (time to market), (3) satisfação do usuário e (4) posicionamento estratégico** — alinhe ao que importa aos stakeholders.

**3. Antipadrão Arquitetura Orientada a E-mail** (pp. 644–646): Pessoas perdem, esquecem ou desconhecem a decisão porque e-mail é ótima ferramenta de comunicação mas péssimo repositório documental. Nunca inclua a decisão no corpo do e-mail — cria múltiplos sistemas de registro, omite justificativas (reativando o Dia da Marmota) e quebra o controle de revisões/substituições. Em vez disso, cite APENAS natureza/contexto + link para o sistema único de registro (wiki/servidor de arquivos) e aplique o filtro de destinatários: notifique diretamente APENAS quem é impactado diretamente (exemplo da Sandra, p. 645: *"Olá, Sandra, tomei uma decisão importante sobre comunicação entre serviços que afeta você diretamente. Por favor, consulte a decisão no link a seguir: ..."*).

**Significância Arquitetural (Michael Nygard)** (pp. 646–647): Derruba o mito de que tecnologia específica seria mera decisão 'técnica' — se suporta diretamente desempenho ou escalabilidade, É decisão de arquitetura. Adota as cinco áreas **arquitetonicamente significativas** de **Michael Nygard** (*Release It!*, 2ª ed., Pragmatic Bookshelf, 2018): **(1) Estrutura** (padrões/estilos, ex.: compartilhar código entre microsserviços afetando contextos delimitados), **(2) Características não funcionais** (atributos essenciais como desempenho), **(3) Dependências** (acoplamento afetando escalabilidade, modularidade, agilidade, testabilidade, confiabilidade), **(4) Interfaces** (acesso/orquestração por gateway, hub, barramento, adaptador, proxy de API, contratos, versionamento e depreciação) e **(5) Técnicas de construção** (plataformas, frameworks, ferramentas e processos com impacto arquitetural).

### Princípio: Decida no Último Momento Responsável, Justifique com Valor de Negócio e Notifique via Link Único
- **Regra:** Restrinja decisões formais às cinco dimensões arquitetonicamente significativas de Michael Nygard, decida quando o custo do atraso superar o risco com validação do time, una racional técnico a valor de negócio alinhado e envie notificações direcionadas apontando para um registro único.
- **Por que vale:** Cada salvaguarda rompe um elo da cadeia de falhas Cobrindo Seus Ativos -> Dia da Marmota -> Arquitetura Orientada a E-mail.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Cita a definição de antipadrão de Andrew Koenig e mapeia a cadeia progressiva: Cobrindo Seus Ativos -> Dia da Marmota -> Arquitetura Orientada a E-mail (pp. 641–646).
- Apresenta a Figura 21-1 (Último Momento Responsável: Custo sólido vs. Risco pontilhado), Paralisia da Análise, exemplo do cache replicado do Catalog (p. 643), filme Dia da Marmota de 1993 + quatro justificativas de negócio (custo, time to market, satisfação do usuário, posicionamento estratégico, p. 644) e exemplo de e-mail para Sandra (p. 645).
- Define as cinco áreas arquitetonicamente significativas de Michael Nygard (Release It! 2ª ed., 2018): Estrutura, Características não funcionais, Dependências, Interfaces e Técnicas de construção (pp. 646–647).

**Inferência:**
- Filtrar decisões pelas cinco lentes de Nygard antes de redigir um ADR evita tanto subgovernança (ignorar escolhas tecnológicas críticas para desempenho) quanto excesso de governança (policiar estilo local de código).

*O checklist de triagem gRPC/Protobuf em fintech abaixo é um exemplo criado aplicando os cinco critérios de Nygard ao lado dos exemplos do livro (Catalog, divisão de monólito e Sandra).*

### Exemplo Prático (Criado): Aplicando os 5 Critérios de Nygard e Quebrando os 3 Antipadrões em uma Decisão de Protocolo Checkout->Ledger
- **Cenário:** Uma equipe de fintech debate trocar JSON/REST por gRPC + Protobuf entre Checkout e Ledger sob pressão de sprint.
- **Implementação:** Filtre pelas 5 lentes de Nygard, rode um spike de carga de 2 dias com devs no Último Momento Responsável, combine latência com satisfação do usuário/conversão e notifique apenas times de Checkout e Ledger via link único.

```text
1. Nygard Filter: YES (Nonfunctional: p99 < 40ms; Dependencies: schema coupling; Interfaces: Protobuf versioning)
2. Anti-Covering-Your-Assets: 2-day load spike with Checkout/Ledger devs confirms memory & serialization gains
3. Anti-Groundhog-Day: Technical (p99 drops 110ms -> 22ms) + Business (User Satisfaction: -1.8% checkout drop-off)
4. Anti-Email-Driven: Slack/Email to Checkout & Ledger leads ONLY -> "Interservice protocol decision affecting Checkout/Ledger: <ADR-URL>"
```

- **Resultado:** A decisão sai no prazo, alinhada aos KPIs de negócio, evita rediscussões no trimestre seguinte e mantém uma única fonte de verdade.

### Como Aplicar
1. Filtre decisões candidatas pelas 5 áreas arquitetonicamente significativas de Michael Nygard (Estrutura, Características não funcionais, Dependências, Interfaces, Técnicas de construção).
2. Identifique o Último Momento Responsável (quando o custo do atraso cruza o risco) e valide em spikes colaborativos com equipes de dev.
3. Documente justificativa técnica E de negócio alinhada aos stakeholders (custo, time to market, satisfação do usuário ou posicionamento estratégico).
4. Armazene em um sistema único de registro e envie e-mail/mensagem APENAS a impactados diretamente com contexto + link — nunca cole a decisão no e-mail.
- **Onde usar:** Sempre que surgirem decisões de estrutura, características não funcionais, acoplamento, interfaces ou tecnologias/construção transversais.
- **Quando NÃO usar:** Não aplique governança formal de decisão de arquitetura a detalhes locais fora das cinco áreas de Nygard.
- **Verificação:** A decisão nomeia suas áreas de Nygard, inclui justificativa de negócio alinhada aos stakeholders e circula apenas como link para um local canônico?

### Trade-Offs e Erros Comuns
- **Esperar até o Último Momento Responsável (Figura 21-1, p. 642)** Reduz risco de erro ao coletar evidências e feedback dos devs, ao custo de atraso crescente — passar do ponto vira Paralisia da Análise e equipes bloqueadas.
- [Erro comum] Cobrindo Seus Ativos: adiar decisões indefinidamente por medo até travar times em Paralisia da Análise.
- [Erro comum] Dia da Marmota: fornecer apenas justificativa técnica (ou nenhuma), causando rediscussões infinitas.
- [Erro comum] Arquitetura Orientada a E-mail: colar o texto da decisão em e-mails amplos, criando registros paralelos obsoletos.

### Links
- [extends] **architectural-thinking/sec-2-3-analyzing-trade-offs**: O Capítulo 21 estende a lente de antipadrões de Andrew Koenig e pensamento de trade-offs do Capítulo 2 para o ciclo humano de decisão e comunicação.

- **Termos de busca:** Covering Your Assets Last Responsible Moment Analysis Paralysis Catalog replicated cache Groundhog Day 1993 Bill Murray business justification cost time to market user satisfaction strategic positioning Email-Driven Architecture Sandra email Architecturally Significant Michael Nygard Release It 2018 Structure Nonfunctional Dependencies Interfaces Construction techniques antipadrões decisão arquitetura último momento responsável dia da marmota

---

## §21.3.1–21.3.2 · Registros de Decisões de Arquitetura (ADRs): Estrutura de 7 Seções, Governança e ADR 76 do GGG (pp. 647–659)

> **Ideia simples:** Um Registro de Decisão de Arquitetura (ADR) é um documento enxuto de 1–2 páginas que captura uma decisão em sete seções: as cinco centrais de Nygard (Título, Status, Contexto, Decisão, Consequências) mais as duas extensões de governança de Richards e Ford (Conformidade — idealmente uma função de aptidão automatizada com ArchUnit/NetArchTest — e Notas com metadados). Prazos de RFC, critérios objetivos de aprovação (Custo = licenças + hardware + horas × taxa FTE, Impacto entre equipes, Segurança), voz afirmativa explicando o PORQUÊ e links bidirecionais de substituição transformam decisões em memória institucional executável.

**Origens e Ferramentas** (pp. 647–648): **Michael Nygard** divulgou os ADRs em um **post de blog de 2011**, e o **ThoughtWorks Technology Radar (2017)** recomendou ampla adoção. São arquivos curtos de 1–2 páginas (texto puro, wiki, AsciiDoc ou Markdown) para uma única decisão. **Nat Pryce** (coautor de *Growing Object-Oriented Software, Guided by Tests*, Addison-Wesley, 2009) criou a CLI open-source **ADR Tools** (numeração, localização, substituição); o engenheiro alemão **Micha Kops** publicou ótimos exemplos práticos.

**Estrutura Básica de 7 Seções** (**Figura 21-2**, pp. 648–656): Cinco seções centrais (**Título, Status, Contexto, Decisão, Consequências**) + duas adições fortemente recomendadas (**Conformidade, Notas**) + seção opcional **Alternativas** para análises extensas:
- **Título (p. 649)**: Numerado sequencialmente e sem ambiguidade (ex.: *"42. Uso de mensageria assíncrona entre os serviços de Pedido e Pagamento"*).
- **Status (pp. 650–652)**: Três estados — **`Proposto`** (aguarda aprovação superior/ARB), **`Aceito`** (aprovado para implementação), **`Substituído`** (trocado por outro ADR; **SOMENTE um ADR Aceito pode virar Substituído** — um Proposto é editado até ser Aceito). Links bidirecionais preservam o histórico: `ADR 42` (`Status: Substituído por 68`) <-> `ADR 68` (*"Uso de REST entre Pedido e Pagamento"*, `Status: Aceito, substitui o 42`).
- **Box — ADRs e Pedidos de Comentários / RFC (p. 651)**: Status temporário **`Request for Comments`** com prazo definido (ex.: **`STATUS: Request for Comments, prazo: 09 JAN 2026`**) para colher feedback do time antes de fechar em `Proposto` ou `Aceito`.
- **Critérios e Limites de Aprovação (pp. 651–652)**: Força acordo explícito sobre autonomia vs. aprovação pelo ARB usando **três critérios iniciais**: **(1) Custo** (licenças/software + hardware adicional + esforço = `horas estimadas × taxa padrão FTE` obtida com PO/PM; ex.: *"custos acima de US$ 5.000 exigem aprovação do ARB"*), **(2) Impacto entre equipes** e **(3) Segurança**.

**Contexto, Decisão, Consequências, Conformidade e Notas** (pp. 652–656):
- **Contexto (p. 652)**: Forças em jogo (*"Qual situação me força a tomar esta decisão?"*) e breve lista de alternativas (ex.: Pedido enviando dados ao Pagamento via REST ou mensageria assíncrona); documenta a própria arquitetura.
- **Decisão (pp. 652–653)**: Voz afirmativa e **imperativa** segundo Nygard (*"Usaremos mensageria assíncrona entre serviços"* em vez de *"Acho que seria a melhor escolha"*), destacando o **PORQUÊ** acima do **COMO**. Exemplo: um arquiteto escolhe **gRPC** por baixa latência (aceitando maior acoplamento); anos depois, sem ADR, outro arquiteto troca para **REST** por consistência e dispara **timeouts** em sistemas upstream.
- **Consequências (pp. 653–654)**: Impactos positivos/negativos e trade-offs. Exemplo: mensageria assíncrona fire-and-forget para publicar avaliações reduz latência de **3.100 ms para 25 ms** ao custo de tratamento assíncrono complexo de erros (ex.: moderação de palavrões sem feedback imediato) — documentar o acordo negócio+arquitetura evita atritos futuros.
- **Conformidade (pp. 654–655, Figura 21-3)**: Verificação manual vs. funções de aptidão automatizadas (**ArchUnit** em Java, **NetArchTest** em C#). Exemplo n-camadas: todo objeto compartilhado da camada de Negócio deve ficar na camada aberta de Serviços via anotação `@SharedService` + `@Test public void shared_services_should_reside_in_services_layer()` validando `.resideInAPackage("..services..")` (gerando histórias para criar e aplicar `@SharedService`).
- **Notas (pp. 655–656)**: Sete metadados úteis mesmo com Git: *Autor original, Data de aprovação, Aprovado por, Data de substituição, Data da última modificação, Modificado por, Última modificação*.

**Exemplo Completo — ADR 76 do Going, Going, Gone** (**Figura 21-4**, pp. 656–659): Entre dezenas de decisões do GGG (separar UIs de licitante/leiloeiro, híbrido microsserviços+EDA, RTP para vídeo, API Gateway único, filas separadas), o **ADR 76 (`Filas separadas para os serviços Bid Streamer e Bidder Tracker`, Status: `Aceito`)** justifica duas **filas FIFO ponto a ponto** em vez de um tópico pub/sub ou REST via API: (1) unidirecional; (2) ordem FIFO estrita para o `Bid Streamer`; (3) lances repetidos de mesmo valor (*"Alguém dá cem?"*) exigem que `Bid Streamer` pegue só o primeiro enquanto `Bidder Tracker` salva todos — pub/sub exigiria estado compartilhado entre instâncias do `Bid Streamer`; (4) `Bid Streamer` usa cache em memória e `Bidder Tracker` grava em banco mais lento, exigindo contrapressão isolada. **Consequências**: clusterização/HA de filas, envio múltiplo no `Bid Capture` e bypass de checagens de segurança da API (**`ATUALIZAÇÃO: 14 JAN 2025`** o ARB aprovou o trade-off). **Conformidade**: verificada por **revisões manuais periódicas de código** (p. 659). **Notas**: Autora `Subashini Nadella`, Aprovado `Reunião dos Membros do ARB, 14 JAN 2025`. *(Nota editorial: na edição impressa, a legenda da Figura 21-4 e o texto de Conformidade citam `pub/sub`, enquanto o diagrama, o texto e a Decisão do ADR 76 determinam explicitamente filas FIFO ponto a ponto separadas.)*

### Princípio: Uma Decisão por ADR de 7 Seções com Substituição Imutável e Conformidade Automatizada
- **Regra:** Redija ADRs enxutos de 1–2 páginas em voz afirmativa destacando o PORQUÊ, aplique limites claros de aprovação (Custo/Impacto entre equipes/Segurança), faça links bidirecionais de substituição e sustente a Conformidade com testes automatizados ArchUnit/NetArchTest sempre que viável.
- **Por que vale:** Documentar o PORQUÊ e os trade-offs aceitos impede futuros engenheiros de quebrar restrições vitais (como latência de gRPC), enquanto Conformidade automatizada transforma decisões em barreiras vivas no CI.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Credita Michael Nygard (post de 2011), ThoughtWorks Technology Radar (2017), Nat Pryce (ADR Tools, Growing Object-Oriented Software, Guided by Tests 2009) e Micha Kops (pp. 647–648).
- Especifica todas as 7 seções (Figura 21-2, pp. 648–656), substituição ADR 42 <-> ADR 68, box RFC ('prazo: 09 JAN 2026', p. 651), 3 critérios de aprovação (Custo = horas × taxa FTE ex. >US$ 5.000, Impacto entre equipes, Segurança), história gRPC vs. REST, trade-off 3.100 ms -> 25 ms em avaliações assíncronas e teste Java ArchUnit @SharedService da Figura 21-3.
- Apresenta o ADR 76 completo do GGG (pp. 656–659, Figura 21-4, autora Subashini Nadella, ARB 14 JAN 2025).

**Inferência:**
- Até o pequeno descompasso impresso na legenda da Figura 21-4 ('pub/sub' na legenda vs. 'filas separadas' na Decisão) comprova por que manter o ADR e seus diagramas sincronizados a cada revisão é essencial.

*O exemplo trabalhado reproduz o teste Java ArchUnit exato do livro (p. 655) e a estrutura completa do ADR 76 do GGG (pp. 658–659) sem números inventados.*

### Exemplo Prático (Criado): Teste de Conformidade ArchUnit (Fig. 21-3) e ADR 76 Completo do GGG (pp. 655–659)
- **Cenário:** Dois artefatos do livro: (1) governar objetos compartilhados da camada de Negócio em uma arquitetura em camadas via função de aptidão automatizada; e (2) decidir topologia de mensageria entre Bid Capture, Bid Streamer e Bidder Tracker no GGG.
- **Implementação:** Expresse Conformidade como código ArchUnit executável (com histórias para @SharedService) e registre justificativa multifatorial + aprovação de segurança do ARB no ADR 76.

```text
// 1. Automated ADR Compliance Fitness Function (Java / ArchUnit, p. 655)
@Test
public void shared_services_should_reside_in_services_layer() {
    classes().that().areAnnotatedWith(SharedService.class)
        .should().resideInAPackage("..services..")
        .check(myClasses);
}

// 2. GGG ADR 76 Summary (pp. 658-659)
TITLE:  ADR 76. Separate Queues for Bid Streamer and Bidder Tracker Services
STATUS: Accepted
DECISION: Separate point-to-point FIFO queues (unidirectional; strict FIFO order;
          avoids shared dedupe state across Bid Streamer instances for duplicate
          "Do I hear one hundred?" bids; dedicated DB backpressure for Bidder Tracker)
CONSEQUENCES: HA queue clustering; multi-queue publish; bypasses API security checks
              (UPDATE 14 JAN 2025: ARB approved security trade-off)
NOTES:  Author: Subashini Nadella | Approved: ARB Members Meeting, 14 JAN 2025
```

- **Resultado:** Ambas as regras arquiteturais permanecem verificáveis e auditáveis muito após a saída dos autores originais, eliminando erosão silenciosa e rediscussões.

### Como Aplicar
1. Padronize o modelo de 7 seções (Título, Status, Contexto, Decisão, Consequências, Conformidade, Notas) em Markdown/AsciiDoc (ou CLI ADR Tools de Nat Pryce), máximo de 1–2 páginas.
2. Publique limites claros de autoaprovação vs. ARB cobrindo Custo (software + hardware + horas × taxa FTE, ex.: >US$ 5.000), Impacto entre equipes e Segurança.
3. Circule rascunhos com status 'Request for Comments, prazo: <data>' antes de passar para Proposto/Aceito.
4. Escreva a Decisão em voz afirmativa ('Usaremos...') focando no PORQUÊ, registre ônus aceitos em Consequências, conecte Conformidade ao ArchUnit/NetArchTest e crie links bidirecionais ao substituir ADRs.
- **Onde usar:** Toda decisão arquitetonicamente significativa em projetos novos ou legados.
- **Quando NÃO usar:** Não substitua um ADR Proposto (edite-o diretamente até ser Aceito) e não misture múltiplas decisões não relacionadas em um único ADR extenso.
- **Verificação:** Todo ADR Aceito usa voz afirmativa, explica o PORQUÊ, documenta trade-offs negativos, define Conformidade manual ou automatizada e preenche Notas?

### Trade-Offs e Erros Comuns
- **Adicionar janela RFC e funções de aptidão automatizadas na Conformidade (pp. 651, 654–655)** Adiciona tempo inicial de revisão e histórias extras de engenharia (ex.: criar anotação @SharedService), em troca de adesão muito maior dos devs e prevenção contínua contra erosão.
- [Erro comum] Redação passiva/hesitante na Decisão ('Acho que talvez...') deixando dúvida se a decisão foi realmente tomada.
- [Erro comum] Marcar um ADR Proposto como Substituído em vez de editá-lo até a aprovação.
- [Erro comum] Omitir Conformidade ou Notas, deixando regras arquiteturais sem verificação e sem rastreabilidade.

### Links
- [applies] **measuring-and-governing-architecture-characteristics/sec-6-2-governance-and-fitness-functions**: A seção Conformidade dos ADRs operacionaliza diretamente as funções de aptidão com ArchUnit e NetArchTest do Capítulo 6.
- [extends] **choosing-the-appropriate-architecture-style/sec-19-3-distributed-case-study-going-going-gone**: O ADR 76 formaliza a decisão de filas FIFO entre serviços dentro do estudo de caso Going, Going, Gone do Capítulo 19.

- **Termos de busca:** ADR Architecture Decision Record Michael Nygard 2011 ThoughtWorks Technology Radar 2017 Nat Pryce ADR Tools Micha Kops Title Status Proposed Accepted Superseded RFC Request for Comments deadline 09 JAN 2026 FTE rate approval threshold $5000 Context Decision commanding voice gRPC REST timeout Consequences 3100ms 25ms Compliance ArchUnit NetArchTest SharedService Notes ADR 76 Subashini Nadella ARB 14 JAN 2025 Bid Streamer Bidder Tracker

---

## §21.3.3–21.3.7 · Armazenamento de ADRs, Documentação, Normas, Sistemas Existentes e IA Generativa / LLMs (pp. 659–666)

> **Ideia simples:** Em organizações maiores, mantenha os ADRs fora dos repositórios individuais de código para garantir acesso universal e dar casa adequada a decisões de integração e corporativas (`architecture decisions/` -> `application/{common, app1, app2}`, `integration/`, `enterprise/`). Além de novos projetos, ADRs atuam como documentação viva (complementando diagramas C4 e ArchiMate), transformam normas impopulares em regras justificadas e resgatam a memória institucional em sistemas legados. Por fim, IA Generativa e LLMs baseiam-se em probabilidade e 'melhores práticas' genéricas — possuem conhecimento, mas carecem de sabedoria arquitetural; use-os para revelar trade-offs esquecidos enquanto humanos traduzem prioridades de negócio em características.

**Armazenamento de ADRs Fora de Repos de App em Organizações Maiores** (**Figura 21-5**, pp. 659–663): Cada ADR deve ter seu próprio arquivo ou página wiki. Richards e Ford alertam CONTRA guardar ADRs no mesmo repositório Git do código da aplicação em empresas maiores por **dois motivos**: (1) nem todos que precisam ler têm acesso ao repo Git do aplicativo; e (2) o repo de uma aplicação não serve para ADRs de integração, corporativos ou comuns a todas as aplicações. Recomenda-se um **repositório Git dedicado de ADRs** acessível a todos, **wiki com modelo** ou **servidor de arquivos compartilhado** renderizado por wiki/docs, organizado de forma consistente (**Figura 21-5**): `application/common/` (regras válidas para todos os apps, ex.: `@Framework` em Java ou `[Framework]` em C#), `application/<app>/` (`app1`, `app2`), `integration/` (comunicação entre aplicações/serviços/sistemas) e `enterprise/` (regras globais, ex.: *"Todo acesso ao banco de dados de um sistema será apenas pelo sistema proprietário"*).

**ADRs como Documentação, para Normas e em Sistemas Existentes** (pp. 663–664):
- **ADRs como Documentação (p. 663)**: Embora surjam padrões de diagramação (**Modelo C4 de Simon Brown** e **ArchiMate do The Open Group**), não há padrão consensual para documentação de arquitetura. ADRs preenchem essa lacuna: `Contexto` descreve a área e opções, `Decisão` explica o PORQUÊ (a melhor documentação de arquitetura) e `Consequências` registra trade-offs (ex.: desempenho vs. escalabilidade).
- **ADRs para Normas/Padrões (pp. 663–664)**: Desenvolvedores rejeitam normas baseadas em controle. Expressar normas como ADRs obriga a justificar `Contexto`, O QUE + PORQUÊ (`Decisão`) e impactos (`Consequências`). Se não há justificativa sólida, a norma não deve existir; entender o porquê aumenta a adesão e reduz contestações.
- **ADRs com Sistemas Existentes (p. 664)**: ADRs retroativos para decisões relevantes já em produção (ex.: serviços compartilhando um banco único) revelam valor mesmo quando os autores originais saíram da empresa — investigar alternativas e trade-offs constrói memória institucional ('brain trust'), valida ou invalida escolhas legadas e expõe ineficiências e falhas de concepção.

**IA Generativa e LLMs nas Decisões de Arquitetura** (pp. 665–666, adição da 2ª edição): LLMs podem decidir entre mensageria, streaming ou event sourcing; banco monolítico ou de domínio; serviço único de `Payment Processing` ou um por tipo de pagamento? Pela **Primeira Lei da Arquitetura**, a resposta é sempre **'depende!'** — não existem 'melhores práticas' fora de contexto. LLMs operam por **probabilidade** ('melhor prática' mais provável para o prompt), enquanto arquitetura exige **traduzir preocupações de negócio** (time to market, crescimento sustentado) em **características arquiteturais** (manutenibilidade, testabilidade, implantabilidade) e pesar trade-offs contextuais — algo que requer anos de experiência. Exemplo do livro (p. 666): `Payment Processing` único vs. por tipo de pagamento é um trade-off **manutenibilidade vs. desempenho** (serviço único = melhor desempenho; múltiplos serviços = melhor manutenibilidade -> quando **time to market** domina, manutenibilidade vence desempenho -> serviços separados). **Melhor uso de IA Generativa**: pedir ao LLM para **delinear possíveis trade-offs** da decisão a fim de identificar trade-offs esquecidos. Tese final: ***"Embora as ferramentas de IA generativa tenham muito conhecimento, falta-lhes a sabedoria necessária para tomar a decisão de arquitetura mais apropriada."***

### Princípio: Centralize ADRs por Escopo, Reaproveite-os no Ciclo de Vida e Restrinja LLMs à Descoberta de Trade-Offs
- **Regra:** Armazene ADRs em repositório/wiki central acessível particionado por escopo (`application/common`, `application/<app>`, `integration`, `enterprise`), combine-os com diagramas C4/ArchiMate, normas justificadas e auditorias de legados, e use LLMs para listar trade-offs esquecidos — nunca para escolher arquitetura probabilisticamente.
- **Por que vale:** Visibilidade entre equipes torna real a governança de integração e corporativa, enquanto separar a amplitude de conhecimento de LLMs da sabedoria contextual humana impede arquiteturas copiadas por 'melhor prática'.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Alerta contra guardar ADRs em repos Git de apps em empresas grandes (acesso + escopos fora do app) e define a taxonomia em 4 escopos na Figura 21-5 (pp. 659–663), citando @Framework/[Framework] (`common`) e acesso ao BD apenas pelo sistema proprietário (`enterprise`).
- Cita o Modelo C4 de Simon Brown e o ArchiMate do The Open Group (p. 663), ADRs para normas justificadas (pp. 663–664) e ADRs retroativos para sistemas em produção (p. 664).
- Avalia IA Generativa e LLMs (pp. 665–666): probabilidade vs. trade-offs, Payment Processing único vs. por tipo (manutenibilidade vs. desempenho sob prioridade de time to market), melhor uso = listar trade-offs esquecidos e conclusão 'conhecimento vs. sabedoria'.

**Inferência:**
- Usar um LLM como revisor adversarial de trade-offs durante a fase RFC fortalece diretamente a seção Consequências sem abrir mão da autoria humana na tradução negócio->características.

*O padrão de prompt de revisão com LLM abaixo é um exemplo criado implementando o cenário Payment Processing da Seção 21.3.7.*

### Exemplo Prático (Criado): Usando um LLM Corretamente no Trade-Off de Divisão do Payment Processing (p. 666)
- **Cenário:** Um arquiteto de pagamentos precisa decidir entre um serviço único de Payment Processing ou serviços separados por meio de pagamento (Cartão, Pix, Boleto, Carteira) sob meta agressiva de time to market.
- **Implementação:** O humano traduz o direcionador de negócio (time to market -> manutenibilidade > desempenho), escolhe serviços separados e consulta o LLM apenas para auditar pontos cegos da seção Consequências.

```text
BAD Prompt:  "What is the best practice: single Payment service or one per payment type?"
             -> Produces probabilistic consensus divorced from your business context.

GOOD Prompt: "We translated our #1 business goal (time to market) into Maintainability > Performance
             and tentatively chose separate services per payment type. List 8 non-obvious negative
             trade-offs, failure modes, and operational costs we may have missed for our ADR Consequences."
             -> Surfaces reconciliation joins, PCI scope duplication, shared fraud-rule drift.
```

- **Resultado:** A sabedoria humana mantém o controle da decisão alinhada ao negócio enquanto o conhecimento do LLM amplia a cobertura de riscos em minutos.

### Como Aplicar
1. Provisione um repositório central acessível de ADRs (repo Git dedicado ou wiki) particionado em `application/common`, `application/<app>`, `integration` e `enterprise`.
2. Conecte cada bloco/fronteira de diagramas C4 ou ArchiMate aos ADRs que documentam POR QUE aquela escolha existe.
3. Converta normas corporativas de engenharia em ADRs; elimine qualquer norma que não consiga se justificar em Contexto/Decisão/Consequências.
4. Escreva ADRs retroativos das principais decisões legadas (sobretudo bancos compartilhados) para expor ineficiências e construir memória institucional.
5. Use LLMs estritamente para enumerar trade-offs esquecidos — mantenha a tradução negócio->características e a decisão final sob responsabilidade humana.
- **Onde usar:** Escalar ADRs em empresas com múltiplos times, parear docs com C4/ArchiMate, reformar normas, auditar legados e integrar LLMs em revisões arquiteturais.
- **Quando NÃO usar:** Nunca prenda ADRs de integração ou corporativos em um repositório privado de app e nunca delegue decisões estruturais de trade-off a 'melhores práticas' probabilísticas de LLMs.
- **Verificação:** Qualquer stakeholder encontra ADRs de aplicação, integração e corporativos em um só lugar, toda norma tem ADR justificado e ADRs auxiliados por LLM rastreiam escolhas a direcionadores de negócio?

### Trade-Offs e Erros Comuns
- **Repositório/wiki central dedicado de ADRs vs. repo Git do app (pp. 659–662)** Armazenamento central desacopla levemente commits de ADR dos PRs de código, mas destrava acesso amplo na organização e dá casa coerente a ADRs de `application/common`, `integration` e `enterprise`.
- **Uso de LLMs na tomada de decisões de arquitetura (pp. 665–666)** Oferece amplo conhecimento para revelar trade-offs esquecidos rapidamente, com o risco de induzir erros via 'melhores práticas' probabilísticas se tratado como decisor em vez de parceiro de checklist.
- [Erro comum] Enterrar ADRs corporativos ou de integração em um repositório Git restrito de uma única aplicação.
- [Erro comum] Impor normas corporativas apenas por decreto sem um ADR justificando Contexto, Decisão e Consequências.
- [Erro comum] Pedir a um LLM 'a melhor prática de arquitetura' e colar sua resposta probabilística em um ADR Aceito.

### Links
- [applies] **introduction/sec-1-4-laws-of-software-architecture**: Tanto a justificativa da Decisão no ADR quanto a crítica aos LLMs na Seção 21.3.7 aplicam diretamente a Primeira Lei (tudo é trade-off) e a Segunda Lei (por quê supera como) do Capítulo 1.

- **Termos de busca:** storing ADRs Figure 21-5 architecture decisions application common app1 app2 integration enterprise Framework attribute database owning system ADRs as documentation Simon Brown C4 Model Open Group ArchiMate ADRs for standards existing systems legacy brain trust Generative AI LLMs architecture decisions probability best practices Payment Processing maintainability vs performance time to market knowledge vs wisdom

---

## Todas as 5 Figuras Inspecionadas (Redesenhos Originais)

### Figure 21-1 (p. 642, PDF 642) — O Último Momento Responsável
- **O que mostra:** Um gráfico de duas curvas traçando magnitude (Baixo a Alto) contra Tempo: uma curva pontilhada descendente de Risco cruza uma curva sólida ascendente de Custo no ponto anotado 'Hora de tomar uma decisão'.
- **Como ler:** Leia da esquerda para a direita no Tempo: decidir cedo demais traz alto risco de incerteza; esperar demais dispara o custo do atraso e leva à Paralisia da Análise. Decida exatamente onde Custo cruza Risco.
- **Insight:** Superar Cobrindo Seus Ativos não é pressa nem adiamento infinito — é decidir no cruzamento Custo/Risco colaborando de perto com as equipes de desenvolvimento.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-21-1.svg

```text
High | Risk (dotted) \        / Cost (solid)
     |                \  (*) /
Low  |________________/___\_____ Time ->  [(*) = Time to make a decision]
```

### Figure 21-2 (p. 649, PDF 649) — Estrutura Básica do ADR
- **O que mostra:** O modelo de ADR em 7 seções combinando as cinco seções centrais de Michael Nygard (TÍTULO, STATUS, CONTEXTO, DECISÃO, CONSEQUÊNCIAS) com as duas extensões recomendadas por Richards e Ford (CONFORMIDADE, NOTAS).
- **Como ler:** Leia de cima para baixo desde identidade/ciclo de vida (Título, Status), forças e racional afirmativo (Contexto, Decisão), trade-offs (Consequências), fiscalização (Conformidade) e metadados (Notas).
- **Insight:** Uma estrutura enxuta de 1–2 páginas e 7 seções mantém justificativa, trade-offs e conformidade automatizada unidos em um único contrato legível.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-21-2.svg

```text
[TITLE] -> [STATUS] -> [CONTEXT] -> [DECISION] -> [CONSEQUENCES] -> [COMPLIANCE] -> [NOTES]
```

### Figure 21-3 (p. 655, PDF 655) — Exemplo de Decisão de Arquitetura Governada com ArchUnit
- **O que mostra:** Uma pilha de 5 camadas (Apresentação [Fechada], Negócio [Fechada], Serviços [Aberta], Persistência [Fechada], Banco [Fechada]) onde dois componentes de Negócio chamam um @SharedService na camada aberta de Serviços, acompanhada do teste ArchUnit em Java.
- **Como ler:** Siga os dois componentes da camada de Negócio apontando para o componente compartilhado na camada de Serviços e leia a regra ArchUnit validando o pacote '..services..' no CI.
- **Insight:** Definir Conformidade automatizada no ADR revela trabalho concreto de engenharia (criar @SharedService) que transforma intenção arquitetural em verificação contínua.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-21-3.svg

```text
[Presentation:Closed] -> [Business:Closed (Comp A, Comp B)] -> [Services:Open (@SharedService)] -> [Persistence:Closed] -> [DB:Closed]
```

### Figure 21-4 (p. 657, PDF 657) — ADR 76 do GGG: Filas FIFO Ponto a Ponto Separadas Entre Serviços de Lances
- **O que mostra:** Lances entram no Bid Capture, que publica em duas filas FIFO separadas alimentando Bid Streamer (-> Winner) e Bidder Tracker (-> Bids DB). Nota: a legenda impressa cita 'pub/sub', enquanto o diagrama, o texto e a Decisão do ADR 76 determinam filas FIFO ponto a ponto separadas.
- **Como ler:** Siga os Lances da esquerda para a direita pelo Bid Capture até as duas filas independentes — atendendo a semântica em memória do Bid Streamer e a contrapressão de banco do Bidder Tracker.
- **Insight:** Filas separadas evitam estado compartilhado de deduplicação no Bid Streamer e isolam contrapressão de banco no Bidder Tracker, enquanto o ADR 76 registra a aprovação do trade-off de segurança pelo ARB em 14 JAN 2025.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-21-4.svg

```text
[Bids] -> [Bid Capture] --+--> [FIFO Queue 1] -> [Bid Streamer] -> [Winner]
                          +--> [FIFO Queue 2] -> [Bidder Tracker] -> (Bids DB)
```

### Figure 21-5 (p. 661, PDF 661) — Exemplo de Estrutura de Diretórios para Armazenar ADRs
- **O que mostra:** Uma hierarquia dedicada de pastas/wiki com raiz em `architecture decisions/` e ramos `application/` (`common/`, `app1/`, `app2/`), `integration/` e `enterprise/`.
- **Como ler:** Mapeie cada ADR à pasta de seu escopo — regras comuns em `application/common`, específicas em `application/app1|app2`, comunicação entre sistemas em `integration` e regras globais em `enterprise`.
- **Insight:** Armazenar ADRs fora dos repositórios individuais de apps garante visibilidade entre times e dá casa definitiva para decisões de integração e corporativas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-21-5.svg

```text
architecture decisions/ -> { application/{common, app1, app2}, integration, enterprise }
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] Thoughtworks Technology Radar Vol. 32 (Abr 2025): Architecture Advice Process (Trial) Substitui ARBs Gargalo (2025-04-09)
- **Fonte primária:** https://www.thoughtworks.com/en-us/radar/techniques/architecture-advice-process (Thoughtworks Technology Advisory Board (incl. Neal Ford & Rebecca Parsons) · Thoughtworks Technology Radar Volume 32 — Techniques (Trial))
- **O que mudou:** Em abril de 2025 (Volume 32, anel Trial), a Thoughtworks destacou o Architecture Advice Process como substituto prático para Comitês de Revisão de Arquitetura (ARBs) centralizados. Em vez de rotear decisões por um comitê aprovador que trava o fluxo, qualquer equipe próxima ao problema decide desde que consulte formalmente pares afetados e especialistas e registre o porquê em ADRs leves.
- **Relação com o Cap. 5:** Atualiza o fluxo de Status/Aprovação da Seção 21.3.1 (que modela `Proposto` -> aprovação central pelo ARB acima de limites como US$ 5.000), mostrando como organizações de alto desempenho combinam RFC + ADRs leves com aconselhamento descentralizado em vez de bloqueio central.
- **Ação prática:** Mantenha os ADRs de 7 seções e janelas de RFC com prazo do FSA2, mas transforme arquitetos seniores e ARBs de aprovadores bloqueantes em conselheiros obrigatórios para preservar o fluxo dos times.
