# FSA2 Capítulo 13: Estilo de Arquitetura Microkernel

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 308–331 (PDF 308–331)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch13-microkernel-architecture
- **Cobertura do Ledger:** 25 extracted, 0 merged, 0 skipped (25/25 accounted; pending Step 4 blind exam)

> **Resumo direto:** Também conhecido como Arquitetura de Plug-ins, o Microkernel é um estilo monolítico (quantum = 1) formado por um Sistema Central mínimo e estável (ou caminho feliz) mais Componentes Plug-in autônomos que isolam lógica volátil, especializada e personalizável. Único estilo arquitetural capaz de suportar particionamento de DOMÍNIO e TÉCNICO simultaneamente, combina Custo `$`, Simplicidade 4★ e sólidas notas 3★ em Modularidade/Manutenibilidade/Testabilidade/Implantabilidade/Evoluibilidade/Responsividade — impulsionando produtos (Eclipse, PMD, Jira, Jenkins, Chrome, WildFly) e sistemas corporativos personalizáveis (imposto de renda IRS Form 1040, sinistros de seguros por jurisdição, avaliação Go Green).

## §13.1 · Topologia Microkernel, Definições do Sistema Central, Variações de Núcleo e Variantes de UI (pp. 308–315)

> **Ideia simples:** O Microkernel (Arquitetura de Plug-ins) divide uma aplicação monolítica em duas partes: um Sistema Central estável (seja a funcionalidade mínima para rodar, como o editor básico do Eclipse, ou o caminho feliz geral) e Componentes Plug-in independentes que absorvem complexidade ciclomática e personalizações. O núcleo pode ser estruturado em camadas, modular ou em serviços de domínio, enquanto a UI pode ser embutida, separada ou ela própria um microkernel.

Criada há décadas e ainda amplamente usada, a arquitetura **Microkernel** (ou de **Plug-ins**) encaixa-se naturalmente em **aplicações baseadas em produto** baixadas e instaladas como monólito único no cliente — e também brilha em **aplicações corporativas personalizadas** sujeitas a forte customização, como uma seguradora nos EUA com regras distintas por estado ou uma transportadora internacional sujeita a variações legais e logísticas (p. 308). Sua topologia básica (**Figura 13-1**, p. 309) reúne dois tipos de componente em um monólito relativamente simples: um **Sistema Central (Core)** e **Componentes Plug-in** independentes.

Richards & Ford apresentam **duas definições complementares de Sistema Central** (§13.2.1, p. 309): (1) formalmente, a **funcionalidade mínima necessária para executar o sistema** — como o **Eclipse IDE**, cujo núcleo é um editor de texto básico (abrir, alterar, salvar) que só se torna um IDE utilizável ao instalar plug-ins; e (2) o **caminho feliz** — o fluxo geral de processamento sem lógica personalizada. Ao extrair a alta **complexidade ciclomática** (cadeias `if/else if` por cliente ou dispositivo) do núcleo para plug-ins isolados, o Microkernel eleva extensibilidade, manutenibilidade e testabilidade.

Retomando a **Go Green** (reciclagem de eletrônicos do Capítulo 7, pp. 310–311): em vez de manter `if (deviceID.equals("iPhone6s")) ... else if ("iPad1") ... else if ("Galaxy5")` dentro de `assessDevice()`, o núcleo consulta `pluginRegistry.get(deviceID)`, instancia via reflexão (`Class.forName(plugin).getConstructor().newInstance()`) e chama `devicePlugin.assess()`. Incluir um novo dispositivo exige apenas criar o plug-in e registrá-lo, sem tocar no núcleo.

**Variantes do Núcleo e da UI (pp. 311–315):** Conforme porte e complexidade, o núcleo pode ser implementado como **Núcleo em Camadas (particionamento técnico)** ou **Núcleo Modular (particionamento de domínio)** (**Figura 13-2**, p. 312) — ou dividido em serviços de domínio implantados separadamente, cada qual com seus plug-ins (ex.: núcleo `Payment Processing` com plug-ins para cartão de crédito, PayPal, crédito em loja, cartão-presente e ordem de compra). Da mesma forma, a **Figura 13-3** (imagem p. 314, legenda p. 315) mostra **três variantes de UI**: (1) **UI embutida** na mesma implantação, (2) **UI separada** em outra unidade chamando o núcleo backend e (3) **Ambas Microkernel** — UI microkernel separada chamando núcleo backend microkernel.

### Princípio: Mantenha o Núcleo Mínimo e Estável; Mova a Complexidade Ciclomática de Personalização para Plug-ins Isolados
- **Regra:** Restrinja o Sistema Central ao caminho feliz invariável e à orquestração de plug-ins, refatorando ramificações por dispositivo, estado ou cliente para plug-ins autônomos chamados via registro.
- **Por que vale:** Isolar ramos condicionais voláteis impede que customizações frequentes forcem alterações arriscadas e regressões amplas no fluxo central.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Define Microkernel (Plug-in) para software de produto e domínios corporativos personalizáveis (seguros por estado nos EUA, transporte internacional) na Figura 13-1 (pp. 308–309).
- Fornece as duas definições de Sistema Central: funcionalidade mínima (editor básico do Eclipse IDE) e caminho feliz retirando complexidade ciclomática (p. 309).
- Demonstra a refatoração de `assessDevice()` da Go Green de cadeia `if/else if` para consulta dinâmica em `pluginRegistry` com reflexão (pp. 310–311).
- Ilustra variações de núcleo em Camadas vs. Modular (Figura 13-2), plug-ins no serviço de domínio `Payment Processing` (cartão, PayPal, crédito em loja, vale-presente, ordem de compra) e três variantes de UI (Figura 13-3, pp. 311–315).

**Inferência:**
- Em bases modernas fortemente tipadas, contêineres de injeção de dependência ou `ServiceLoader` (Java) / varredura de assemblies (.NET) costumam substituir `Class.forName` direto mantendo exatamente o mesmo desacoplamento.

*O código antes-e-depois de `assessDevice` da Go Green foi extraído diretamente da p. 310 do livro.*

### Exemplo Prático (Criado): Go Green `assessDevice()` — Extraindo Complexidade Ciclomática para Plug-ins de Dispositivo (p. 310)
- **Cenário:** A Go Green recicla centenas de eletrônicos, cada qual com regras próprias de avaliação (`iPhone6s`, `iPad1`, `Galaxy5`, etc.). Codificar ramos no núcleo explode a complexidade ciclomática e obriga editar o núcleo a cada novo modelo.
- **Implementação:** Extraia as regras de cada dispositivo para uma implementação autônoma de `DevicePlugin` e deixe o Sistema Central localizá-la e invocá-la genericamente via `pluginRegistry`.

```text
// BEFORE: High cyclomatic complexity embedded in Core System (p. 310)
public void assessDevice(String deviceID) {
  if (deviceID.equals("iPhone6s"))      { assessiPhone6s(); }
  else if (deviceID.equals("iPad1"))    { assessiPad1(); }
  else if (deviceID.equals("Galaxy5"))  { assessGalaxy5(); }
  else { /* hundreds more device models... */ }
}

// AFTER: Generic Microkernel Core dispatching to isolated DevicePlugin (p. 310)
public void assessDevice(String deviceID) {
  String plugin = pluginRegistry.get(deviceID);
  Class<?> theClass = Class.forName(plugin);
  Constructor<?> constructor = theClass.getConstructor();
  DevicePlugin devicePlugin = (DevicePlugin) constructor.newInstance();
  devicePlugin.assess();
}
```

- **Resultado:** Suportar um novo modelo de smartphone exige zero alteração no Sistema Central — apenas criar o novo plug-in e atualizar o registro.

### Como Aplicar
1. Identifique o caminho feliz estável (ou núcleo mínimo) versus as ramificações voláteis por cliente, região ou item.
2. Escolha o particionamento interno do núcleo (Camadas vs. Modular) e a variante de UI (Embutida, Separada ou Duplo Microkernel).
3. Substitua cadeias condicionais no núcleo por uma interface padrão de plug-in e consulta ao registro.
- **Onde usar:** Produtos instaláveis on-premises, ferramentas de desenvolvimento/IDEs e fluxos corporativos com muitas variações por jurisdição, dispositivo ou cliente.
- **Quando NÃO usar:** Aplicações cujas regras centrais mudam toda sprint sem variação plugável clara (onde Monólito Modular ou Baseada em Serviços se encaixam melhor).
- **Verificação:** Você consegue integrar uma nova variante de cliente/dispositivo/jurisdição adicionando um plug-in e uma entrada no registro sem editar o código do Sistema Central?

### Trade-Offs e Erros Comuns
- **UI Embutida (1 deploy) vs. UI Separada / Duplo Microkernel (2 deploys)** UI embutida preserva simplicidade máxima de pacote único para produtos instaláveis, enquanto uma UI separada (ou microkernel) desacopla a evolução visual e a extensibilidade do front-end ao custo de manter duas implantações e contratos de API.
- [Erro comum] Deixar cadeias `if/else` crescentes de personalização dentro do Sistema Central em vez de extrair plug-ins.
- [Erro comum] Superprojetar uma UI em Duplo Microkernel quando a interface não tem necessidade real de telas extensíveis por clientes.

### Links
- [builds-on] **layered-architecture/sec-10-1-topology-and-physical-variants**: A Figura 13-2 mostra como a Arquitetura em Camadas pode servir diretamente como estrutura interna tecnicamente particionada de um núcleo Microkernel.
- [builds-on] **modular-monolith-architecture/sec-11-1-topology-and-structural-options**: A Figura 13-2 também mostra um Monólito Modular atuando como núcleo Microkernel particionado por domínio.

- **Termos de busca:** microkernel plug-in architecture core system minimal functionality Eclipse IDE happy path cyclomatic complexity Go Green assessDevice layered core modular core Payment Processing UI variants embedded separate dual microkernel

---

## §13.2 · Empacotamento e Acesso Remoto de Plug-ins, Espectro da Microkernalidade, Registro e Contratos (pp. 315–321)

> **Ideia simples:** Plug-ins isolam código volátil e não devem depender uns dos outros. Conectam-se ponto a ponto (pacotes/namespaces em compilação como `app.plugin.<domínio>.<contexto>` ou bibliotecas em runtime via OSGi/Penrose/Jigsaw/Prism) OU remotamente via REST/mensageria assíncrona (continuando como 1 quantum pois tudo passa pelo núcleo monolítico). Os sistemas ocupam o espectro da 'microkernalidade' — de microkernels puros (Eclipse, linters) a produtos extensíveis (navegadores) — integrados por um Registro e Contratos padrão (com Adaptadores para terceiros).

**Componentes Plug-in e Empacotamento Ponto a Ponto (§13.2.2, pp. 315–317):** Plug-ins são componentes autônomos e independentes que isolam lógica especializada, personalizável e altamente volátil — idealmente com **zero dependência entre si**. Plug-ins ponto a ponto (invocação de método/função na classe de entrada) dividem-se em **tempo de execução** (adicionados/removidos sem reimplantar o núcleo nem outros plug-ins via **OSGi** [Java], **Penrose** [Java], **Jigsaw** [Java] ou **Prism** [.NET]) e **tempo de compilação** (muito mais simples de gerir, mas qualquer mudança exige reimplantar o monólito inteiro). Fisicamente, podem ser **bibliotecas compartilhadas** (**Figura 13-4**, p. 316: JAR, DLL, Ruby Gem como `assessment_iphone6s.jar`, `assessment_ipad4.jar`, `assessment_galaxy5.jar`) ou, mais facilmente, **pacotes/namespaces no mesmo repositório** (**Figura 13-5**, p. 317) seguindo a semântica recomendada de 4 nós: **`app.plugin.<domínio>.<contexto>`** (ex.: `app.plugin.assessment.iphone6s` — o 2º nó `plugin` explicita regras rígidas de autonomia, o 3º `assessment` agrupa por domínio e o 4º `iphone6s` identifica o contexto específico).

**Acesso Remoto a Plug-ins (§13.2.2, Figura 13-6, pp. 317–318):** Plug-ins também podem rodar como serviços independentes (ou microsserviços em contêineres) acionados via **REST ou mensageria assíncrona**. **Nuance arquitetural crucial:** mesmo com plug-ins remotos, a arquitetura **continua sendo de quantum único (1)** porque toda requisição passa primeiro pelo núcleo monolítico! **Vantagens:** maior desacoplamento, escalabilidade/vazão, trocas em runtime sem OSGi/Jigsaw/Prism e comunicação assíncrona elevando a responsividade (na Go Green, o núcleo dispara avaliação assíncrona e o plug-in notifica de volta por outro canal assíncrono). **Trade-offs:** torna o sistema distribuído (dificultando produtos locais de terceiros), eleva custo e complexidade de deploy e traz risco de indisponibilidade remota (se um plug-in REST cai, a requisição falha).

**O Espectro da "Microkern-ality" (§13.2.3, Figura 13-7, pp. 318–319):** *"Nem todos os sistemas que suportam plug-ins são microkernels, mas todos os microkernels suportam plug-ins."* O grau de microkernalidade depende de quanta funcionalidade independente (e volatilidade) existe no núcleo. À **esquerda (Menos funcional / microkernels "puros")** ficam ferramentas como **Eclipse IDE** ou **linters de AST** (o núcleo gera a árvore sintática abstrata e tem pouca utilidade sem plug-ins de regras). À **direita (Mais funcional)** ficam **navegadores Web** (Chrome, Firefox), plenamente funcionais mesmo sem nenhum plug-in. Avaliar a volatilidade do núcleo guia o posicionamento nesse espectro.

**Registro (§13.2.4, pp. 319–320) e Contratos (§13.2.5, pp. 320–321):** O núcleo descobre plug-ins por meio de um **Registro** contendo nome, contrato de dados e detalhes de protocolo remoto (ex.: entrada `AuditChecker` em software fiscal com contrato de entrada/saída em XML). Vai de um simples `Map<String, String>` interno (p. 320 mostra ponto a ponto `"Iphone6sPlugin"`, mensageria `"iphone6s.queue"` e REST `"https://atlas:443/assess/iphone6s"`) até ferramentas como **Apache ZooKeeper** ou **Consul**. **Contratos** padronizam comportamento, entrada e saída em XML, JSON ou objetos; para plug-ins de terceiros com contratos próprios, usa-se um **Adaptador (Adapter)** preservando o núcleo limpo. Nas pp. 320–321, a interface `AssessmentPlugin` (`assess()`, `register()`, `deregister()`) retorna `AssessmentOutput` (`assessmentReport` formatado, `resell` Boolean, `value` Double, `resellPrice` Double) — cabendo ao plug-in formatar `assessmentReport` e ao núcleo apenas exibi-lo sem conhecer seus detalhes.

### Princípio: Padronize Contratos e Namespaces de Plug-ins; Adapte Terceiros sem Poluir o Núcleo
- **Regra:** Use `app.plugin.<domínio>.<contexto>` (ou bibliotecas compartilhadas) com registro e contrato uniforme por domínio, envolva contratos de terceiros com Adaptadores e adote plug-ins remotos REST/mensageria apenas quando o desacoplamento em runtime justificar a complexidade distribuída.
- **Por que vale:** Contratos uniformes e limites explícitos mantêm o núcleo totalmente cego aos detalhes internos dos plug-ins e impedem que lógica de terceiros vaze para o núcleo.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Contrasta plug-ins em runtime (OSGi, Penrose, Jigsaw em Java; Prism em .NET) vs. tempo de compilação, bibliotecas compartilhadas (Figura 13-4) e convenção de 4 nós `app.plugin.<domínio>.<contexto>` (Figura 13-5) (pp. 315–317).
- Explica acesso remoto via REST/mensageria (Figura 13-6), afirmando explicitamente que continua sendo quantum único (1) pois tudo entra pelo núcleo monolítico, e detalha trade-offs de assincronismo vs. distribuição (pp. 317–318).
- Define o Espectro da 'Microkern-ality' (Figura 13-7): microkernels puros (Eclipse IDE, linters de AST) vs. navegadores completos com plug-ins (Chrome, Firefox) (pp. 318–319).
- Detalha Registro (exemplo XML `AuditChecker`, ZooKeeper, Consul, `HashMap` Java com 3 modos) e Contratos (Adaptador para terceiros, interface `AssessmentPlugin` e `AssessmentOutput`, núcleo exibe `assessmentReport` sem interpretá-lo) (pp. 319–321).

**Inferência:**
- Versionar a interface de contrato (ex.: `AssessmentPluginV1` vs. `AssessmentPluginV2`) permite que um Adaptador faça ponte segura para plug-ins antigos de terceiros enquanto novos retornam campos extras.

*Tanto o `HashMap` do Registro em 3 protocolos quanto o contrato `AssessmentPlugin` / `AssessmentOutput` vêm diretamente das pp. 320–321 do livro.*

### Exemplo Prático (Criado): Registro Multiprotocolo da Go Green e Contrato Padrão `AssessmentPlugin` (pp. 320–321)
- **Cenário:** Registrando o plug-in de avaliação `iPhone6s` para acesso ponto a ponto, mensageria ou REST e definindo o contrato Java uniforme que devolve `assessmentReport` já formatado.
- **Implementação:** Mantenha os endereços dos plug-ins no mapa de registro do núcleo (ou ZooKeeper/Consul) e exija que todo plug-in (ou Adaptador de terceiros) implemente `AssessmentPlugin`.

```text
// 1) Simple Registry inside Core System showing 3 access styles (p. 320)
Map<String, String> registry = new HashMap<String, String>();
static {
  // point-to-point access example
  registry.put("iPhone6s", "Iphone6sPlugin");
  // messaging example
  registry.put("iPhone6s", "iphone6s.queue");
  // restful example
  registry.put("iPhone6s", "https://atlas:443/assess/iphone6s");
}

// 2) Standard Domain Contract (p. 321)
public interface AssessmentPlugin {
  public AssessmentOutput assess();
  public String register();
  public String deregister();
}
public class AssessmentOutput {
  public String  assessmentReport; // formatted by plug-in; core just displays it
  public Boolean resell;           // true = third-party resale; false = safe disposal
  public Double  value;            // calculated value (when resell == true)
  public Double  resellPrice;      // recommended resale price (when resell == true)
}
```

- **Resultado:** O Sistema Central exibe `assessmentReport` e age sobre `resell`/`resellPrice` sem conhecer nenhuma regra ou formatação específica de dispositivo.

### Como Aplicar
1. Comece com plug-ins de namespace em compilação (`app.plugin.<domínio>.<contexto>`), adotando troca em runtime (OSGi/Jigsaw/Prism) ou acesso remoto só quando realmente necessário.
2. Defina um contrato padrão por domínio de plug-in (XML, JSON ou interface tipada) e envolva plug-ins de terceiros com um Adaptador.
3. Comece com um mapa de registro em memória e evolua para ZooKeeper/Consul apenas quando precisar de descoberta dinâmica remota.
- **Onde usar:** Qualquer microkernel que exija fronteiras claras de plug-ins, extensibilidade para terceiros ou execução remota assíncrona opcional.
- **Quando NÃO usar:** Evite plug-ins remotos via REST em produtos locais instaláveis ou sempre que o núcleo fizer chamadas síncronas muito frequentes aos plug-ins.
- **Verificação:** Todo namespace de plug-in segue `app.plugin.<domínio>.<contexto>` (ou JAR/DLL isolado) e o núcleo permanece livre de código específico para contratos de terceiros?

### Trade-Offs e Erros Comuns
- **Plug-ins ponto a ponto (namespace em compilação / OSGi em runtime) vs. Remotos via REST/Mensageria** Namespaces ponto a ponto são mais simples e têm menor latência (compilação exige redeploy total; OSGi/Jigsaw/Prism adicionam complexidade de hot-swap). REST/mensageria remotos permitem atualizações em runtime sem frameworks especiais, melhor desacoplamento e assincronismo — mas continuam 1 quantum e trazem custo, complexidade distribuída e risco de falha de rede.
- [Erro comum] Achar que plug-ins remotos via REST transformam o Microkernel em arquitetura multiquantum quando toda requisição ainda atravessa o núcleo monolítico único.
- [Erro comum] Escrever código personalizado `if (pluginName == ...)` no núcleo para plug-ins de terceiros em vez de usar um Adaptador para o contrato padrão.

### Links
- [builds-on] **architecture-styles-foundations/sec-9-1-monolithic-vs-distributed-and-fallacies**: Plug-ins remotos via REST ativam imediatamente as Falácias da Computação Distribuída do Capítulo 9 (latência, falhas, banda) mesmo mantendo o sistema em 1 quantum.
- [extends] **component-based-thinking/sec-8-1-component-scope-and-role**: Aplica as convenções de namespace do Capítulo 8 (`app.plugin.<domínio>.<contexto>`) para tornar fronteiras de plug-ins imediatamente descobríveis e governáveis.

- **Termos de busca:** OSGi Penrose Jigsaw Prism shared library JAR DLL Gem app.plugin domain context remote REST messaging single quantum microkern-ality spectrum linter AST browser Chrome Firefox registry AuditChecker ZooKeeper Consul HashMap Adapter AssessmentPlugin AssessmentOutput

---

## §13.3 · Topologias de Dados, Opções em Nuvem, Riscos Comuns (Núcleo Volátil e Dependências), Governança e Topologias de Equipe (pp. 321–326)

> **Ideia simples:** O Sistema Central possui o banco de dados principal e passa os dados necessários aos plug-ins (protegendo plug-ins de mudanças de esquema), enquanto plug-ins podem ter armazenamentos privados externos ou embutidos (ex.: regras por dispositivo). Os dois riscos centrais são núcleo volátil e inferno de dependências transitivas entre plug-ins — governados por funções de aptidão de churn no controle de versão, testes de contrato e divisão clara entre equipes alinhadas a fluxo, habilitadoras (testes A/B), subsistema complicado e plataforma.

**Topologias de Dados (§13.3, Figura 13-8, pp. 321–323):** A maioria dos microkernels opera como monólito sobre uma **única base de dados (em geral relacional)**. Ponto fundamental: **plug-ins NÃO devem conectar-se diretamente ao banco central compartilhado**; o **Sistema Central** lê o banco e repassa os dados necessários a cada plug-in para que alterações de esquema afetem apenas o núcleo, preservando o desacoplamento. Contudo, cada plug-in **pode possuir seu próprio armazenamento de dados privado** acessível só a ele — **externo** (como na Figura 13-8) ou **embutido/em memória** (ex.: um plug-in da Go Green com um banco simples ou motor de regras contendo as regras específicas daquele dispositivo).

**Considerações sobre a Nuvem (§13.4, p. 324):** Por serem tipicamente monolíticos, microkernels oferecem três opções de granularidade grossa: (1) implantar **toda a aplicação na nuvem** (instalações ou contêineres); (2) manter **apenas os dados na nuvem** com o microkernel **on-premises**; ou (3) rodar o **núcleo on-premises** e hospedar **plug-ins na nuvem**. Os autores alertam contra a perda de **responsividade** na opção 3: chamadas de plug-ins são frequentes e trafegam volume considerável de dados, fazendo a latência de rede entre núcleo local e plug-ins em nuvem gerar sobrecarga indesejável.

**Dois Riscos Comuns (§13.5, pp. 324–325):** (1) **Núcleo volátil (§13.5.1):** O núcleo precisa ser **o mais estável possível** após o desenvolvimento inicial, pois o valor do estilo é isolar mudanças nos plug-ins. Churn constante no núcleo indica má avaliação de volatilidade e exige refatoração. (2) **Dependências entre plug-ins (§13.5.2):** Microkernels funcionam melhor com **plug-ins livres de dependência** (dependem apenas do núcleo, nunca entre si). Microkernels complexos como o **Eclipse IDE** às vezes permitem dependências entre plug-ins, obrigando o núcleo a resolver conflitos de **dependências transitivas** (dois plug-ins exigindo versões diferentes da mesma biblioteca base) — uma dor de cabeça a evitar sempre que possível.

**Governança (§13.6, p. 325) e Topologias de Equipe (§13.7, p. 326):** A governança verifica se a filosofia do microkernel está sendo honrada por **quatro controles**: (1) **Verificações de volatilidade do núcleo** — funções de aptidão ligadas ao **churn no controle de versão**, não apenas ao código estático; (2) **Taxa de variação do núcleo**; (3) **Testes de contrato** (essenciais quando plug-ins suportam versões distintas durante evolução gradual); e (4) **Outras verificações estruturais de topologia**. Nas equipes, a divisão natural é Núcleo vs. Plug-ins: **Equipes alinhadas a fluxo** constroem o núcleo (e opcionalmente plug-ins); **Equipes habilitadoras** se destacam isolando **testes A/B e experimentos** em plug-ins; **Equipes de subsistema complicado** isolam processamento especializado (como analytics) em plug-ins sofisticados acionados pelo núcleo; e **Equipes de plataforma** cuidam da operação como em outros monólitos.

### Princípio: Meça o Churn do Núcleo no Git, Proíba Acesso Direto de Plug-ins ao Banco Central e Elimine Dependências entre Plug-ins
- **Regra:** Centralize leituras/escritas do banco compartilhado no Núcleo, execute funções de aptidão no CI verificando churn do núcleo no controle de versão e zero imports entre plug-ins, e mantenha testes de contrato versionados.
- **Por que vale:** Proteger a estabilidade do núcleo e eliminar grafos transitivos entre plug-ins preserva a implantabilidade, testabilidade e evoluibilidade 3★ ao longo de anos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Proíbe acesso direto de plug-ins ao banco central compartilhado (núcleo repassa dados pelo desacoplamento), permitindo bancos próprios externos ou embutidos por plug-in (Figura 13-8, pp. 321–323).
- Lista 3 opções de nuvem de granularidade grossa e alerta que núcleo local + plug-ins em nuvem prejudica responsividade pelas chamadas frequentes com carga alta (p. 324).
- Destaca Núcleo Volátil (§13.5.1) e Dependências de Plug-ins / conflitos transitivos citando o Eclipse IDE (§13.5.2) (pp. 324–325).
- Enumera 4 controles de governança (churn de volatilidade no controle de versão, taxa de variação do núcleo, testes de contrato, verificações estruturais) e mapeia as 4 Topologias de Equipe, incluindo testes A/B em equipes habilitadoras e plug-ins de analytics em subsistema complicado (pp. 325–326).

**Inferência:**
- Acompanhar a razão `commits_núcleo / (commits_núcleo + commits_plugins)` em janelas móveis de 90 dias transforma o controle de volatilidade dos autores em um alerta concreto (ex.: disparar se >20% após o lançamento).

*O script de churn no git e a regra ArchUnit de isolamento de plug-ins abaixo são exemplos criados implementando os quatro controles de governança descritos na p. 325.*

### Exemplo Prático (Criado): Automatizando Governança Microkernel: Churn do Núcleo no Git e Zero Acoplamento entre Plug-ins (p. 325)
- **Cenário:** Um microkernel de seguros enfrenta regressões crescentes porque desenvolvedores editam o Sistema Central com frequência e importam classes auxiliares de plug-ins de outros estados.
- **Implementação:** Combine uma função de aptidão de churn no controle de versão (monitorando estabilidade do núcleo) com uma regra ArchUnit proibindo imports entre plug-ins e acesso direto ao banco central a partir de `app.plugin..`.

```text
# 1) Core Volatility / Churn Fitness Check (version-control metric, p. 325)
CORE_COMMITS=$(git log --since='90 days ago' --oneline -- src/core | wc -l)
TOTAL_COMMITS=$(git log --since='90 days ago' --oneline -- src/ | wc -l)
# Alert architect to refactor if CORE_COMMITS / TOTAL_COMMITS > 0.20 post-MVP

// 2) Structural & Data-Isolation ArchUnit Rules (Java)
@ArchTest
static final ArchRule plugins_cannot_access_central_db_or_each_other =
  noClasses().that().resideInAPackage("..app.plugin..")
    .should().dependOnClassesThat().resideInAPackage("..app.core.persistence..");
// Plus slice rule: slices().matching("..app.plugin.(*)..").should().notDependOnEachOther();
```

- **Resultado:** Picos de churn no núcleo disparam refatoração antes que a estabilidade se perca, enquanto plug-ins permanecem sem dependências mútuas e desacoplados do esquema central.

### Como Aplicar
1. Passe dados do Núcleo para os plug-ins via DTOs de contrato; dê aos plug-ins bancos privados (externos ou embutidos) apenas para regras exclusivas do plug-in.
2. Mantenha Núcleo e plug-ins colocalizados (ambos locais ou ambos na nuvem), salvo se plug-ins remotos assíncronos forem projetados para latência.
3. Automatize verificações de churn do núcleo no controle de versão, regras de zero dependência entre plug-ins e testes de contrato multiversão.
- **Onde usar:** Plataformas de produto longevas e sistemas corporativos regulados nos quais plug-ins evoluem continuamente via equipes habilitadoras ou de subsistema complicado enquanto o Núcleo permanece sólido.
- **Quando NÃO usar:** Evite separar um Núcleo on-premises de plug-ins síncronos hospedados na nuvem sobre links WAN.
- **Verificação:** Os plug-ins estão impedidos de consultar diretamente o banco central, livres de dependências entre si e monitorados por alertas de churn do núcleo no controle de versão?

### Trade-Offs e Erros Comuns
- **Plug-ins livres de dependência vs. Dependências entre plug-ins (ex.: Eclipse IDE)** Plug-ins sem dependências mantêm o Núcleo simples, eliminam conflitos de versão e facilitam testes; permitir dependências entre plug-ins habilita ecossistemas ricos (como o Eclipse), mas obriga o Núcleo a resolver conflitos complexos de dependências transitivas.
- [Erro comum] Permitir que plug-ins façam consultas SQL diretas no banco relacional central do Núcleo, acoplando cada plug-in às migrações centrais.
- [Erro comum] Implantar o Núcleo on-premises e plug-ins síncronos verbosos na nuvem, destruindo a responsividade com viagens de rede WAN.
- [Erro comum] Permitir edições livres no Núcleo toda sprint sem medir churn no controle de versão, transformando o Microkernel em monólito instável.

### Links
- [implements] **measuring-governing-characteristics/sec-6-2-fitness-functions**: A governança de volatilidade do núcleo ilustra uma função de aptidão que atua sobre o histórico do controle de versão e não apenas sobre código estático.
- [related] **modular-monolith-architecture/sec-11-2-communication-data-cloud-risks**: Ambos os estilos equilibram um banco monolítico central com armazenamentos privados seletivos por componente (Figura 11-6 vs. Figura 13-8).

- **Termos de busca:** microkernel data topology central database plugin data store cloud responsiveness volatile core plugin dependencies transitive dependency version conflict Eclipse governance version control churn contract tests team topologies A/B testing

---

## §13.4 · Avaliações da 2ª Edição, Particionamento de Domínio e Técnico e Casos de Uso Reais (pp. 326–331)

> **Ideia simples:** O Microkernel é único por ser o ÚNICO estilo arquitetural que pode ser particionado tanto por DOMÍNIO quanto TECNICAMENTE (quantum = 1). Na 2ª Edição recebe Custo `$`, Simplicidade 4★, Modularidade/Manutenibilidade/Testabilidade/Implantabilidade/Evoluibilidade/Responsividade todos em 3★ (podendo até ficar mais rápido ao desligar plug-ins desnecessários, como no WildFly/JBoss) e 1★ em Escalabilidade/Elasticidade/Tolerância a falhas — brilhando em ferramentas (Eclipse, PMD, Jira, Jenkins, Chrome, Firefox) e grandes apps corporativos (software fiscal IRS Form 1040 e sinistros de seguros multiestado).

**Particionamento Duplo Único e Quantum Singular (§13.8, pp. 326–327):** O Microkernel é o **único estilo arquitetural** do livro que pode ser **particionado tanto por domínio quanto tecnicamente**. Embora a maioria seja tecnicamente particionada, o forte isomorfismo domínio-arquitetura gera microkernels particionados por domínio quando cada local ou cliente exige configuração própria ou extensibilidade de recursos (ex.: **Jira**, **Eclipse IDE**). Seu quantum arquitetural é **sempre 1** porque todas as requisições passam pelo núcleo para alcançar os plug-ins.

**Avaliações Exatas da 2ª Edição (Figura 13-9, pp. 327–329):** Custo `$`, Simplicidade **4★** e **seis características todas com 3★**: **Modularidade, Manutenibilidade, Testabilidade, Implantabilidade, Evoluibilidade e Responsividade** — o quadro de engenharia mais equilibrado entre todos os estilos monolíticos! O motivo: isolar funcionalidades voláteis em plug-ins autônomos reduz o escopo de testes e o risco de deploy (especialmente em runtime) e acelera respostas a mudanças (ex.: adicionar ou remover um formulário fiscal quando a lei muda). **Responsividade recebe 3★** porque apps microkernel costumam ser compactos, sofrem menos com o antipadrão **Architecture Sinkhole** (Cap. 10) e podem ser acelerados **desligando plug-ins desnecessários** — como no **WildFly** (antigo **JBoss Application Server**), que roda muito mais rápido ao desativar clustering, caching e mensageria não utilizados. Já **Escalabilidade, Elasticidade e Tolerância a falhas ficam em 1★** devido à implantação monolítica.

**Casos de Uso em Produtos e Grandes Empresas (§13.9, pp. 329–331):** Além de ferramentas de desenvolvimento (**Eclipse IDE, PMD, Jira, Jenkins**) e navegadores (**Chrome, Firefox**), os autores detalham dois grandes casos corporativos: (1) **Software de Declaração de Impostos nos EUA (IRS Form 1040):** O formulário básico de 2 páginas **Form 1040** atua como **Sistema Central (driver)** resumindo o imposto devido, enquanto cada formulário e planilha auxiliar que alimenta uma linha (como renda bruta) é um **plug-in** independente — isolando mudanças constantes da lei fiscal. (2) **Processamento de Sinistros de Seguros:** Cada jurisdição (como estados americanos) tem regras próprias — por exemplo, alguns estados obrigam **troca gratuita de para-brisa** danificado por pedra e outros não. Grandes **motores de regras** (frameworks declarativos visuais/DSL) frequentemente viram uma **Grande Bola de Lama** exigindo um exército de analistas, devs e testadores para alterar uma regra. Com Microkernel, o fluxo padrão de abertura e tramitação de sinistro fica no **Sistema Central** estável, e cada jurisdição vive em um plug-in autônomo (em código ou instância dedicada do motor de regras), permitindo adicionar, editar ou remover jurisdições sem afetar o restante.

### Princípio: Explore o Ponto Ótimo 3★ de Engenharia do Microkernel Sempre que a Personalização For o Eixo Dominante de Mudança
- **Regra:** Escolha Microkernel quando um fluxo estável precisar absorver muitos conjuntos independentes de regras por cliente, jurisdição, produto ou regulação — e desative plug-ins ociosos para manter a execução enxuta.
- **Por que vale:** Entrega 3★ em todas as características de engenharia a custo monolítico `$`, evitando que motores de regras centralizados degenerem em Grande Bola de Lama.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Identifica Microkernel como o ÚNICO estilo capaz de suportar particionamento de Domínio e Técnico (quantum = 1) (p. 327).
- Publica as notas exatas da 2ª Edição na Figura 13-9 (p. 328): Custo `$`, Domínio e técnico, 1 quantum, Simplicidade 4★, Modularidade/Manutenibilidade/Testabilidade/Implantabilidade/Evoluibilidade/Responsividade 3★, Escalabilidade/Elasticidade/Tolerância a falhas 1★.
- Explica Responsividade 3★ pelo porte menor, menor Architecture Sinkhole (Cap. 10) e desligamento de plug-ins ociosos citando WildFly (antigo JBoss Application Server) sem clustering, caching e mensageria (p. 329).
- Detalha casos reais: Eclipse IDE, PMD, Jira, Jenkins, Chrome, Firefox, software fiscal americano IRS Form 1040 de 2 páginas e sinistros de seguros por jurisdição (exemplo de troca gratuita de para-brisa atingido por pedra; evitando Grande Bola de Lama em motores de regras) (pp. 329–331).

**Inferência:**
- Comparando os estilos monolíticos dos Caps. 10–13, o Microkernel é o monólito com notas mais altas em Manutenibilidade, Implantabilidade, Modularidade, Testabilidade e Evoluibilidade (todos 3★), sendo a escolha monolítica superior quando extensibilidade e isolamento de regras superam escala horizontal.

*Os casos IRS Form 1040 e sinistros de seguros multiestado vêm diretamente das pp. 329–331; o blueprint de plug-ins por jurisdição abaixo é um exemplo criado sintetizando a arquitetura de sinistros descrita no livro.*

### Exemplo Prático (Criado): Microkernel de Sinistros de Seguros Multiestado Substituindo Motor de Regras em Bola de Lama (pp. 330–331)
- **Cenário:** Uma seguradora automotiva nos EUA precisa aplicar regras estaduais divergentes (como troca gratuita de para-brisa atingido por pedra em certos estados vs. franquia padrão em outros) sem quebrar outros estados a cada mudança legal.
- **Implementação:** Mantenha abertura padrão do sinistro, antifraude e pagamento no Sistema Central estável; empacote as regras de cada estado em um plug-in isolado `app.plugin.claims.<estado>` em código ou instância dedicada do motor de regras.

```text
Core System (stable claim lifecycle: File -> Verify Policy -> Assess -> Settle)
  Registry lookup by jurisdictionCode -> ClaimJurisdictionPlugin
    ├── app.plugin.claims.fl  (Florida: free rock-damaged windshield rule + FL rules DB)
    ├── app.plugin.claims.tx  (Texas: standard deductible + TX regulatory rules)
    └── app.plugin.claims.ca  (California: CA consumer-protection endorsements)

Change impact when Florida updates windshield law:
  • Edit/test/deploy ONLY app.plugin.claims.fl
  • Zero regression risk to TX, CA, or Core claim workflow
```

- **Resultado:** Elimina o exército de analistas e testadores antes exigido para alterar um motor de regras monolítico compartilhado, entregando 3★ em testabilidade, implantabilidade e evoluibilidade.

### Como Aplicar
1. Audite o domínio buscando forte isomorfismo núcleo-vs.-personalização (produtos, jurisdições, formulários fiscais, dispositivos, meios de pagamento).
2. Valide se Escalabilidade, Elasticidade e Tolerância a falhas 1★ (implantação monolítica) atendem seus SLAs operacionais.
3. Desative plug-ins desnecessários por perfil de implantação (padrão WildFly) para maximizar a responsividade 3★.
- **Onde usar:** Ferramentas de produto (IDEs, servidores CI, navegadores, servidores de aplicação) e fluxos corporativos personalizáveis (impostos, seguros multiestado, compliance).
- **Quando NÃO usar:** Sistemas que exigem escala elástica independente massiva por capacidade ou disponibilidade multiquantum isolada (avance para Baseada em Serviços, Orientada a Eventos ou Microsserviços nos Caps. 14–17).
- **Verificação:** Você consegue adicionar um novo formulário fiscal ou estado — ou desativar um módulo ocioso como no WildFly — sem alterar nem deixar lento o Sistema Central?

### Trade-Offs e Erros Comuns
- **Microkernel (3★ em toda engenharia, 1★ escala/falhas) vs. Estilos distribuídos** O Microkernel entrega as maiores notas de engenharia entre monólitos `$` (tudo 3★ mais simplicidade 4★) sem sobrecarga distribuída, abrindo mão de escalabilidade horizontal, elasticidade e tolerância a falhas (todas 1★) por ser um monólito de quantum único.
- [Erro comum] Despejar as regras de todas as jurisdições em um único motor de regras gigante até que alterar uma regra exija um exército de analistas, devs e testadores (Grande Bola de Lama).
- [Erro comum] Entregar todos os plug-ins opcionais ligados por padrão em ambientes sensíveis a desempenho em vez de desativar recursos ociosos como no WildFly.

### Links
- [contrasts-with] **layered-architecture/sec-10-3-governance-teams-ratings-and-use-cases**: O Microkernel evita o antipadrão Architecture Sinkhole da Arquitetura em Camadas e eleva Modularidade, Manutenibilidade, Testabilidade, Implantabilidade e Evoluibilidade todos para 3★.
- [contrasts-with] **pipeline-architecture/sec-12-3-teams-ratings-use-cases**: Ambos são monólitos `$` de 1 quantum e simplicidade 4★, mas Microkernel alcança 3★ em Modularidade, Manutenibilidade e Implantabilidade (vs. 2★ do Pipeline) ao isolar extensões em plug-ins.

- **Termos de busca:** microkernel 2e ratings Figure 13-9 domain and technical partitioning single quantum simplicity 4 stars modularity maintainability testability deployability evolvability responsiveness 3 stars scalability elasticity fault tolerance 1 star WildFly JBoss Eclipse PMD Jira Jenkins Chrome Firefox IRS Form 1040 insurance claims windshield rules engine

---

## Todas as 9 Figuras Inspecionadas (Redesenhos Originais)

### undefined (p. 309, PDF 309) — Componentes Básicos do Estilo de Arquitetura Microkernel
- **O que mostra:** Uma única unidade monolítica contendo um Sistema Central (Core System) ao meio e seis Componentes Plug-in independentes conectados nas laterais por encaixes padronizados.
- **Como ler:** Observe o contorno externo 3D (monólito, quantum = 1), o Sistema Central estável no meio e os Componentes Plug-in conectando-se apenas ao núcleo — nunca entre si.
- **Insight:** Separar a lógica mínima/caminho feliz do núcleo das extensões voláteis em plug-ins garante alta extensibilidade e isolamento limpo dentro de uma implantação simples.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-1.svg

```text
+---------------------------------------------------+
| [Plug-in] --[ ]                   [ ]-- [Plug-in] |
| [Plug-in] --[ ]   Core System     [ ]-- [Plug-in] |
| [Plug-in] --[ ]                   [ ]-- [Plug-in] |
+---------------------------------------------------+
```

### undefined (p. 312, PDF 312) — Variações do Sistema Central na Arquitetura Microkernel
- **O que mostra:** Duas estruturas internas do Sistema Central lado a lado: um Núcleo em Camadas (particionado tecnicamente em Apresentação, Negócio e Persistência) versus um Núcleo Modular (particionado por domínio em 6 componentes de domínio), ambos cercados por plug-ins.
- **Como ler:** Compare as faixas técnicas horizontais no Núcleo à esquerda com a grade de componentes de domínio à direita mantendo a topologia externa de plug-ins idêntica.
- **Insight:** O próprio Sistema Central é flexível — arquitetos podem estruturá-lo em Camadas, Monólito Modular ou até em serviços de domínio separados com plug-ins próprios.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-2.svg

```text
Layered Core (Technical):                 Modular Core (Domain):
[Plug-in]-[ Presentation ]-[Plug-in]      [Plug-in]-[ Domain ][ Domain ]-[Plug-in]
[Plug-in]-[   Business   ]-[Plug-in]      [Plug-in]-[ Domain ][ Domain ]-[Plug-in]
[Plug-in]-[ Persistence  ]-[Plug-in]      [Plug-in]-[ Domain ][ Domain ]-[Plug-in]
```

### undefined (p. 315, PDF 315) — Variantes de Interface do Usuário na Arquitetura Microkernel
- **O que mostra:** Três opções de implantação de UI: (1) UI embutida na unidade única, (2) UI separada em outra unidade chamando o Sistema Central backend e (3) UI separada que também é Microkernel (Núcleo de UI + Plug-ins de UI) chamando o Microkernel backend.
- **Como ler:** Percorra da esquerda para a direita acompanhando o desacoplamento crescente: 1 unidade implantável à esquerda, 2 unidades ao centro e extensibilidade dupla em UI e backend à direita.
- **Insight:** A apresentação não precisa ficar presa ao monólito backend — quando telas também exigem extensibilidade, o próprio front-end pode adotar Microkernel.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-3.svg

```text
1) [ UI -> Core + Plug-ins ]  (1 deploy)
2) [ UI ]  -->  [ Core + Plug-ins ]  (2 deploys)
3) [ Plug-in - UI Core - Plug-in ]  -->  [ Core + Plug-ins ]  (both microkernel)
```

### undefined (p. 316, PDF 316) — Implementação de Plug-ins como Bibliotecas Compartilhadas (Go Green)
- **O que mostra:** Quatro plug-ins ponto a ponto empacotados como bibliotecas compartilhadas independentes (JAR/DLL/Ruby Gem) conectados ao Sistema Central da Go Green, identificados como `assessment_iphone6s.jar`, `assessment_ipad4.jar` e `assessment_galaxy5.jar`.
- **Como ler:** Siga cada seta curva do nome do artefato até a respectiva caixa de Biblioteca Compartilhada acoplada diretamente ao Sistema Central.
- **Insight:** Empacotar cada plug-in de avaliação em seu próprio JAR/DLL/Gem permite isolamento físico limpo e troca em runtime quando combinado com OSGi, Jigsaw ou Prism.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-4.svg

```text
    assessment_iphone6s.jar              assessment_ipad4.jar
               v                                  v
+-------------------------------------------------------------------+
| [Shared library] --[ ]   Core system   [ ]-- [Shared library]     |
| [Shared library] --[ ]                 [ ]-- [Shared library]     |
+-------------------------------------------------------------------+
               ^
    assessment_galaxy5.jar
```

### undefined (p. 317, PDF 317) — Implementação de Plug-ins por Pacote ou Namespace
- **O que mostra:** Quatro plug-ins em tempo de compilação no mesmo repositório organizados pela semântica recomendada de 4 nós `app.plugin.<domínio>.<contexto>`: `app.plugin.assessment.iphone6s`, `app.plugin.assessment.ipad4` e `app.plugin.assessment.galaxy5`.
- **Como ler:** Leia cada namespace da esquerda para a direita: `app` (raiz) -> `plugin` (papel estrito de plug-in) -> `assessment` (domínio) -> `iphone6s` (contexto específico do dispositivo).
- **Insight:** Plug-ins em namespace de compilação eliminam a complexidade operacional de bibliotecas/OSGi mantendo fronteiras cristalinas e fáceis de governar.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-5.svg

```text
  app.plugin.assessment.iphone6s       app.plugin.assessment.ipad4
                v                                  v
+-------------------------------------------------------------------+
| [Plug-in comp.] --[ ]   Core system   [ ]-- [Plug-in comp.]       |
| [Plug-in comp.] --[ ]                 [ ]-- [Plug-in comp.]       |
+-------------------------------------------------------------------+
                ^
  app.plugin.assessment.galaxy5
```

### undefined (p. 318, PDF 318) — Acesso Remoto a Plug-ins Usando REST (ou Mensageria)
- **O que mostra:** Uma unidade de implantação central Core System invocando quatro serviços de Componentes Plug-in implantados separadamente por chamadas de rede `{REST}`.
- **Como ler:** Observe que cada Componente Plug-in reside em seu próprio cubo implantável conectado ao Núcleo via `{REST}` — ainda assim todas as requisições externas entram pelo único Sistema Central.
- **Insight:** Plug-ins remotos destravam desacoplamento em runtime e responsividade assíncrona sem OSGi/Jigsaw/Prism, mas mantêm a arquitetura em 1 quantum adicionando custo distribuído e risco de falha de rede.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-6.svg

```text
[Plug-in] <--{REST}-- +-------------+ --{REST}--> [Plug-in]
                      | Core system |
[Plug-in] <--{REST}-- +-------------+ --{REST}--> [Plug-in]
                      (still 1 quantum)
```

### undefined (p. 319, PDF 319) — O Espectro da "Microkern-ality"
- **O que mostra:** Um espectro contínuo medindo funcionalidade e volatilidade do núcleo, indo de Menos funcional (microkernels 'puros' como Eclipse IDE e linters AST) à esquerda até Mais funcional (produtos completos com plug-ins como navegadores Chrome/Firefox) à direita.
- **Como ler:** Avalie o quanto seu Sistema Central é útil sem nenhum plug-in: utilidade mínima coloca-o à esquerda (microkernel 'puro'), enquanto valor completo isolado coloca-o à direita.
- **Insight:** Todos os microkernels suportam plug-ins, mas nem todo sistema com plug-ins é um microkernel puro — medir a volatilidade do núcleo define seu ponto no espectro.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-7.svg

```text
Less functional  <======== Degree of "microkern-ality" ========>  More functional
(Pure Microkernels:                                              (Plug-in Products:
 Eclipse IDE, AST linters)                                        Chrome, Firefox)
```

### undefined (p. 323, PDF 323) — Topologias de Dados Microkernel: Banco Central e Bancos de Plug-in
- **O que mostra:** Um microkernel monolítico em que o Sistema Central acessa exclusivamente o Banco de Dados central na base, enquanto cada um dos quatro Componentes Plug-in possui seu próprio Data Store isolado nas laterais.
- **Como ler:** Note as setas estritas de propriedade: apenas o Sistema Central conecta-se ao Banco Central, enquanto cada Plug-in acessa exclusivamente seu próprio Data Store privado (externo ou embutido).
- **Insight:** Isolar plug-ins do banco central protege-os de migrações centrais enquanto permite que plug-ins especializados guardem regras de dispositivos/jurisdições em armazenamentos privados.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-8.svg

```text
[Data store] <-- [Plug-in] --[ ]               [ ]-- [Plug-in] --> [Data store]
[Data store] <-- [Plug-in] --[ ]  Core system  [ ]-- [Plug-in] --> [Data store]
                                       |
                                       v
                                  [Database]
```

### undefined (p. 328, PDF 328) — Arquitetura Microkernel: Avaliações de Características na 2ª Edição
- **O que mostra:** Quadro exato da 2ª Edição para Microkernel: Custo $, Particionamento Domínio e técnico (único!), 1 quantum, Simplicidade 4★, Modularidade/Manutenibilidade/Testabilidade/Implantabilidade/Evoluibilidade/Responsividade todos 3★, Escalabilidade/Elasticidade/Tolerância a falhas 1★.
- **Como ler:** Observe na coluna esquerda o particionamento duplo Domínio e Técnico e simplicidade 4★, e na direita a consistência de 3★ em engenharia/responsividade frente ao teto operacional 1★.
- **Insight:** O Microkernel entrega o melhor quadro de engenharia (tudo 3★) entre os estilos monolíticos `$`, sendo a escolha principal quando extensibilidade e isolamento de regras superam escala elástica.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-9.svg

```text
Cost: $ | Partition: Domain & Technical (UNIQUE) | Quanta: 1
Simplicity: 4/5 | Modularity: 3/5 | Maintainability: 3/5
Testability: 3/5 | Deployability: 3/5 | Evolvability: 3/5
Responsiveness: 3/5 | Scalability: 1/5 | Elasticity: 1/5 | Fault tolerance: 1/5
```
