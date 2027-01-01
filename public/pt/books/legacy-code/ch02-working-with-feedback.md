# WELC Capítulo 2: Trabalhando com Feedback

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 9–20 (PDF 32–43)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch02-working-with-feedback
- **Verificação:** 10/10 (2027-01-01) · Ledger 8/17 extracted

> **Resumo direto:** Cuidado sozinho nunca garante mudança segura em software — assim como ninguém quer um cirurgião operando cuidadosamente com uma faca de manteiga. Substituir 'Editar e Rezar' por 'Cobrir e Modificar' prende testes unitários rápidos (<0,1s cada, livres de banco/rede/sistema de arquivos/configuração especial) ao redor dos pontos de mudança como uma morsa de software, entregando localização de erros em um minuto em vez de ambiguidade em baterias noturnas de QA. Superar o Dilema do Código Legado (precisar de testes para mudar com segurança, mas precisar mudar o código para colocar testes) exige incisões conservadoras de quebra de dependências — aceitando cicatrizes cirúrgicas temporárias — guiadas pelo Algoritmo de Mudança em Código Legado em 5 etapas para que ilhas testadas cresçam até formarem continentes.

## §2.1 · Editar e Rezar vs. Cobrir e Modificar, Morsa de Software e Loops de Feedback de Um Minuto vs. Noturnos (pp. 9–11)

> **Ideia simples:** A maioria dos times pratica 'Editar e Rezar' — editar o código com cuidado, rodar a aplicação e testar manualmente torcendo para nada ter quebrado. 'Cobrir e Modificar' envolve a área de mudança com testes unitários rápidos como uma capa protetora e uma morsa de software, detectando alterações indesejadas em um minuto em vez de gerar falhas ambíguas em baterias noturnas de QA.

Feathers contrasta duas formas principais de alterar sistemas (p. 9): Editar e Rezar (o lamentável padrão da indústria) e Cobrir e Modificar. Em Editar e Rezar, desenvolvedores planejam cuidadosamente, estudam o código, editam, rodam o sistema para ver se funcionou e exploram manualmente rezando para nada ter quebrado — redobrando o 'cuidado' em mudanças invasivas. Feathers desmonta a ilusão de que cuidado equivale a segurança com uma analogia marcante: ninguém escolheria um cirurgião operando com uma faca de manteiga apenas porque ele trabalha com cuidado. Mudança eficaz em software, como cirurgia eficaz, exige ferramentas e técnicas adequadas.

Em Cobrir e Modificar, o time envolve o código com uma rede de proteção de testes — não uma rede sob a cadeira, mas 'uma capa que colocamos sobre o código em que estamos trabalhando para garantir que mudanças ruins não vazem e infectem o restante do software' (p. 9). O cuidado continua essencial, mas o feedback rápido permite exercê-lo com muito mais eficácia.

Feathers diferencia dois propósitos fundamentais dos testes (p. 10): o QA tradicional pós-desenvolvimento pratica 'testar para tentar provar corretude' (um ciclo lento de semanas ou meses entre programadores e um grupo separado de testes), enquanto Cobrir e Modificar pratica 'testar para detectar mudanças' (teste de regressão em grão fino). No quadro 'Morsa de Software' ('Software Vise', p. 10, citando o American Heritage Dictionary, 4ª edição: 'dispositivo de fixação composto por duas mandíbulas abertas ou fechadas por parafuso ou alavanca, usado em carpintaria ou metalurgia para manter uma peça em posição'), Feathers explica que testes detectores de mudança prendem o comportamento existente no lugar para alterarmos apenas um pedaço de comportamento por vez.

Feathers demonstra por que testes de regressão precisam descer da interface da aplicação para testes unitários locais usando dois cenários contrastantes (pp. 10–11). No Cenário 1 (QA noturno), você altera uma função complexa, agenda cedo uma rodada noturna antes que as janelas do meio da semana lotem e faz mais 5 mudanças enquanto colegas também editam o sistema. Na manhã seguinte, Daiva do time de testes liga avisando que os testes AE1021 e AE1029 falharam durante a noite — e ninguém sabe qual das suas 6 alterações ou qual commit de colega causou a falha. No Cenário 2 (Testes Unitários Locais), a função já tem ~20 testes unitários. Você os roda (todos verdes), lê os testes para entender o comportamento real, refatora aos poucos (extraindo métodos e movendo condicionais) e roda os 20 testes após cada microalteração. Quando você inverte uma condição por engano, um teste falha e você corrige em cerca de um minuto — entregando código mais claro e novos testes.

### Princípio: Prenda Pontos de Mudança em uma Morsa de Software Rápida Antes de Editar
- **Regra:** Use testes locais detectores de mudança em frações de segundo ao redor do código exato que está editando em vez de depender de testes manuais ou baterias noturnas de QA.
- **Por que vale:** Feedback na escala de minutos localiza um erro imediatamente na última microedição; feedback noturno em lote mistura dezenas de alterações de vários desenvolvedores em horas de depuração às cegas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Nomeia os dois modos de mudança 'Editar e Rezar' vs. 'Cobrir e Modificar' e apresenta a analogia do cirurgião com faca de manteiga e a metáfora da capa protetora (p. 9).
- Contrasta 'testar para tentar provar corretude' com 'testar para detectar mudança' e define o quadro 'Software Vise' citando o American Heritage Dictionary 4ª edição (p. 10).
- Compara o cenário de QA noturno (Daiva ligando sobre os testes falhos AE1021 e AE1029) com um ciclo local de 20 testes unitários que captura uma condição invertida em ~1 minuto (pp. 10–11).

**Inferência:**
- Pipelines modernos de CI que levam 45–90 minutos sofrem exatamente da mesma patologia de localização da bateria noturna de Feathers: desenvolvedores empilham vários commits antes de ver a falha, perdendo a atribuição por passo único.

*O comparativo abaixo resume os dois cenários das pp. 10–11 de Feathers em uma linha do tempo diagnóstica concreta.*

### Exemplo Prático (Criado): QA Noturno (AE1021 / AE1029) vs. Morsa Local de 20 Testes (Cenários do Livro, pp. 10–11)
- **Cenário:** Você precisa refatorar e modificar uma função longa e complexa em uma base compartilhada onde colegas fazem alterações simultâneas.
- **Implementação:** Em vez de fazer 6 edições e agendar uma rodada noturna em nível de aplicação (onde Daiva reporta falhas AE1021/AE1029 na manhã seguinte sem causa raiz clara), rode uma suíte local de ~20 testes unitários após cada microextração ou movimento condicional.

```text
PATH A (Edit & Pray + Overnight QA):  6 edits + teammate edits -> overnight run -> AE1021/AE1029 fail -> hours of blame/debug
PATH B (Cover & Modify + Unit Vise):  20 unit tests green -> invert condition by mistake -> 1 test fails -> undo & fix in ~1 min
```

- **Resultado:** Comprime a recuperação de erros de meio dia de depuração entre times para ~60 segundos e deixa o código mais limpo para o próximo desenvolvedor.

### Como Aplicar
1. Antes de editar lógica legada, verifique se há uma morsa rápida de testes locais cobrindo o comportamento exato que deve ficar fixo.
2. Execute os testes locais após cada pequena edição estrutural (extrair método, mover condicional).
3. Quando um teste falhar após uma microedição, inspecione ou reverta imediatamente essa última edição em vez de abrir uma longa sessão de debugger.
- **Onde usar:** Toda correção de bug, refatoração ou adição de funcionalidade em funções legadas complexas.
- **Quando NÃO usar:** Não trate suítes lentas em nível de aplicação ou rodadas noturnas de QA como substitutas para uma morsa rápida de testes unitários durante a refatoração.
- **Verificação:** Cada passo estrutural é verificado em segundos por testes locais automatizados em vez de exploração manual de UI ou relatórios de QA no dia seguinte.

### Trade-Offs e Erros Comuns
- **Testes de regressão em nível de aplicação vs. testes unitários granulares para feedback de refatoração?** Testes de regressão em nível de aplicação validam fluxos ponta a ponta, mas rodam devagar e borram a origem da falha entre muitas classes; testes unitários granulares apontam erros em segundos após cada pequena edição.
- [Erro comum] Confundir 'trabalhar com cuidado redobrado' (Editar e Rezar) com engenharia segura em código sem testes.
- [Erro comum] Empilhar múltiplas edições arriscadas antes de executar uma suíte noturna ou de CI lenta.

### Links
- [extends] **legacy-code/characterization-tests**: O Capítulo 13 detalha como escrever testes de caracterização que atuam exatamente como a morsa de software de 'testar para detectar mudança' introduzida aqui.
- [extends] **ai-engineering/evaluate-ai-systems**: Espelha o Desenvolvimento Orientado a Avaliações do AIE: avaliações automatizadas rápidas por componente substituem verificações manuais lentas durante edições.

- **Termos de busca:** edit and pray cover and modify surgeon butter knife safety net cloak testing to show correctness testing to detect change software vise Daiva AE1021 AE1029 feedback loop

---

## §2.2 · O Que É Teste Unitário? Os 3 Problemas de Testes Grandes, o Limiar de 0,1s, as 4 Regras Desqualificadoras e Testes de Alto Nível (pp. 12–14)

> **Ideia simples:** Bons testes unitários têm exatamente duas qualidades: executam rápido e ajudam a localizar problemas. Um teste unitário que leva 1/10 de segundo JÁ é lento (30.000 testes levariam quase uma hora), e qualquer teste que acessa banco de dados, comunica-se pela rede, toca o sistema de arquivos ou exige ajustes especiais no ambiente/configuração NÃO é um teste unitário — mesmo escrito em xUnit.

Testes unitários miram as unidades comportamentais mais atômicas de um sistema — funções em código procedural e classes em código orientado a objetos — testadas em isolamento (p. 12). No quadro 'Test Harnesses' (p. 12), Feathers define 'test harness' genericamente como o código de teste escrito para exercitar um trecho de software mais o código necessário para executá-lo (como xUnit e FIT, detalhados no Capítulo 5).

Classes reais raramente vivem em isolamento total (salvo classes simples de dados, pilhas ou filas), mas testar em isolamento é vital porque testes grandes sofrem de três problemas estruturais (pp. 12–13): (1) Localização de erros — quanto mais distante o teste está do código testado, mais difícil é rastrear em qual ponto entre entrada e saída ocorreu a falha; (2) Tempo de execução — testes maiores demoram mais, frustram o time e acabam deixando de ser executados; (3) Cobertura — é difícil conectar um trecho específico de código novo aos valores de alto nível que o exercitam, mesmo com ferramentas de cobertura.

Feathers destaca uma armadilha interligada em quadro (p. 13): você ATÉ conseguiria localizar erros com testes maiores se os rodasse após cada pequena alteração, mas como testes grandes demoram, a tendência humana é evitar rodá-los com frequência suficiente para localizar erros. Assim, bons testes unitários são definidos por duas qualidades pragmáticas (p. 13): (1) Executam rápido. (2) Ajudam a localizar problemas.

Para concretizar o que significa 'rápido', Feathers crava um destaque célebre (p. 13): 'Um teste unitário que leva 1/10 de segundo para rodar é um teste unitário lento.' Ele prova com conta exata (pp. 13–14): em um projeto com 3.000 classes e ~10 testes por classe (30.000 testes), 0,1s por teste soma ~3.000 segundos — quase uma hora! Mesmo metade disso (1.500 classes = 15.000 testes) consome meia hora. Já a 1/100 de segundo (10ms) cada, a suíte cai para 5 a 10 minutos, permitindo rodar um subconjunto continuamente e tudo a cada poucas horas — rumo a um 'código que morde de volta' instantaneamente quando alterado de forma errada.

No quadro canônico das quatro regras (p. 14), Feathers traça uma fronteira operacional rígida: 'Testes unitários rodam rápido. Se não rodam rápido, não são testes unitários. Outros tipos de testes frequentemente se disfarçam de testes unitários. Um teste não é um teste unitário se: 1. Ele fala com um banco de dados. 2. Ele se comunica pela rede. 3. Ele toca o sistema de arquivos. 4. Você precisa fazer coisas especiais no ambiente (como editar arquivos de configuração) para rodá-lo.' Crucialmente, Feathers esclarece que esses testes NÃO são ruins — muitas vezes vale escrevê-los no próprio harness xUnit —, mas é indispensável separá-los dos verdadeiros testes unitários para manter um conjunto rápido executável a cada mudança.

Em 'Testes de Nível Mais Alto' ('Higher-Level Testing', p. 14), Feathers confirma que testes de cenários e interações têm um papel complementar valioso: eles fixam o comportamento de um conjunto de classes de uma vez, muitas vezes facilitando escrever depois os testes unitários para cada classe individual.

### Princípio: Imponha Pureza Estrita em Testes Unitários: Velocidade Abaixo de 10ms e Zero I/O Externo
- **Regra:** Separe qualquer teste que toque banco de dados, rede, sistema de arquivos ou configuração especial de ambiente da suíte rápida de testes unitários para que desenvolvedores a executem continuamente sem fricção.
- **Por que vale:** Assim que testes desaceleram para 100ms+ cada, o tempo da suíte explode na escala do projeto e desenvolvedores param de rodá-los após cada edição — destruindo a localização de erros.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Define unidades atômicas (funções em procedural, classes em OO) e o quadro 'test harness' (xUnit e FIT) (p. 12).
- Lista os 3 problemas de testes grandes: localização de erros, tempo de execução e cobertura (pp. 12–13).
- Enuncia as 2 qualidades de bons testes unitários (rodar rápido; localizar problemas) e o limiar de 1/10 de segundo com a conta explícita de 3.000 classes × 10 testes = 30.000 testes (~1 hora a 0,1s vs. 5–10 min a 0,01s) (pp. 13–14).
- Apresenta as 4 regras desqualificadoras (banco, rede, sistema de arquivos, edição especial de ambiente/configuração), ressalvando que esses testes continuam úteis se mantidos separados (p. 14).
- Observa em Higher-Level Testing que testes de cenários/interações podem travar um conjunto de classes primeiro para facilitar testes unitários individuais depois (p. 14).

**Inferência:**
- Ferramentas modernas de build (Maven Surefire vs. Failsafe, pytest `-m unit` vs. `-m integration`, projetos separados no Jest) implementam diretamente a regra de Feathers de separar testes unitários puros em memória de testes de integração escritos no mesmo framework xUnit.

*A divisão de suítes abaixo é um exemplo criado originalmente aplicando as 4 regras (p. 14) e a matemática de 0,1s (pp. 13–14) de Feathers a um ambiente local/CI.*

### Exemplo Prático (Criado): Separando Testes de Integração Disfarçados da Suíte Rápida de Testes Unitários
- **Cenário:** Um serviço Java tem 4.200 testes JUnit levando 18 minutos porque 350 deles abrem conexões H2/Postgres, leem arquivos de fixture do disco ou exigem `TEST_ENV=staging`.
- **Implementação:** Audite cada teste com os 4 desqualificadores de Feathers (banco, rede, disco, configuração de ambiente), mova os 350 testes com I/O para `integrationTest` (ainda usando JUnit!) e mantenha os 3.850 testes unitários puros em memória em `unitTest` rodando em <4 segundos a cada salvamento.

```text
Audit against Feathers' 4 Rules (p. 14):
  [x] Talks to DB?          -> move to integrationTest
  [x] Crosses network?      -> move to integrationTest
  [x] Touches filesystem?   -> move to integrationTest
  [x] Edits env/config?     -> move to integrationTest
Result: 3,850 true unit tests run in 3.6s (~0.9ms/test) -> developers run after every edit.
```

- **Resultado:** Restaura feedback local abaixo de 5 segundos por edição enquanto mantém os 350 testes de integração rodando de forma limpa em uma etapa separada de CI.

### Como Aplicar
1. Meça a latência por teste; sinalize qualquer suposto teste unitário acima de ~10ms (e certamente qualquer um >=100ms).
2. Verifique cada teste contra as 4 regras desqualificadoras de Feathers: banco de dados, rede, sistema de arquivos e edições especiais de ambiente/configuração.
3. Mantenha testes valiosos de banco/rede/disco em uma suíte separada de integração/alto nível enquanto mantém a suíte unitária pura instantânea e sem dependências externas.
- **Onde usar:** Ao estruturar suítes de testes em repositórios legados ou diagnosticar por que desenvolvedores pararam de rodar testes unitários localmente.
- **Quando NÃO usar:** Nunca apague testes valiosos de integração/alto nível só porque violam as 4 regras — reclassifique-os e separe-os.
- **Verificação:** O comando de testes unitários roda 100% offline, sem banco/disco/configuração especial, e conclui em poucos segundos.

### Trade-Offs e Erros Comuns
- **Testes unitários vs. testes de cenário de alto nível ao começar em um bloco legado sem testes?** Testes de alto nível conseguem travar o comportamento de várias classes rapidamente quando elas ainda estão emaranhadas, mas são mais lentos e localizam mal falhas; use-os como andaime externo temporário para quebrar dependências e construir testes unitários rápidos.
- [Erro comum] Chamar um teste JUnit de 200ms com acesso a banco de dados de 'teste unitário' apenas porque foi escrito no framework JUnit.
- [Erro comum] Misturar testes lentos de disco/rede no comando rápido de testes unitários do ciclo interno do desenvolvedor.

### Links
- [extends] **legacy-code/tools**: O Capítulo 5 detalha os test harnesses xUnit (JUnit, CppUnitLite, NUnit) e FIT/Fitnesse mencionados no quadro Test Harnesses da p. 12.
- [extends] **pragmatic-programmer/pragmatic-projects**: Reforça a disciplina de testes automatizados rigorosos com a matemática concreta de 0,1s e as 4 regras de isolamento de I/O de Feathers.

- **Termos de busca:** unit testing test harnesses xUnit FIT error localization execution time coverage 1/10th second slow unit test 3000 classes 30000 tests 4 rules database network file system environment configuration higher-level testing

---

## §2.3 · Coberturas de Teste, o Dilema do Código Legado, Quebra Conservadora de Dependências e Cicatrizes Cirúrgicas Temporárias (pp. 14–18)

> **Ideia simples:** Tentar cobrir `InvoiceUpdateResponder` e `Invoice` antes de editar expõe o Dilema do Código Legado: queremos testes antes de mudar o código, mas precisamos mudar o código de forma conservadora para quebrar dependências rígidas (`DBConnection`, `InvoiceUpdateServlet`) só para colocar testes. Nessa primeira incisão, suspenda o perfeccionismo estético — aceite cicatrizes cirúrgicas temporárias e cicatrize-as depois que os testes ficarem verdes.

Para mostrar como Cobrir e Modificar começa na prática, Feathers percorre um conjunto concreto de classes Java de faturamento (Figura 2.1, p. 15). Queremos alterar dois pontos de mudança: `InvoiceUpdateResponder.getResponseText() : String` e `Invoice.getValue() : int`. Embora `Invoice` tenha construtor sem argumentos (`Invoice()`) e seja fácil de instanciar em um test harness, o construtor de `InvoiceUpdateResponder` exige duas dependências pesadas: (1) um `DBConnection` real (montar banco real dá trabalho, fica lento e nem queremos testar o banco agora) e (2) um `InvoiceUpdateServlet` (difícil de instanciar e colocar no estado HTTP correto — análogo a lógica presa em classes de GUI desktop sem interface programática).

Feathers crava dois quadros fundamentais na p. 16: primeiro, 'Dependência é um dos problemas mais críticos no desenvolvimento de software. Muito do trabalho com código legado envolve quebrar dependências para que a mudança fique mais fácil.' Segundo, 'O Dilema do Código Legado: Quando alteramos código, devemos ter testes no lugar. Para colocar testes no lugar, frequentemente temos que alterar o código.'

Para escapar do dilema no exemplo de faturamento (pp. 16–17, Figura 2.2), Feathers aplica duas refatorações conservadoras de quebra de dependências do Capítulo 25: (1) Primitivize Parameter (p. 385) — em vez de `InvoiceUpdateResponder` depender de volta de `InvoiceUpdateServlet`, passa-se apenas a `List invoiceIDs` de que ele realmente precisa, rompendo a referência reversa do responder para o servlet (nota: a Figura 2.2 na p. 17 mostra a seta de volta para `InvoiceUpdateServlet` removida com `List invoiceIDs` adicionado ao construtor); e (2) Extract Interface (p. 362) — introduz-se `«interface» IDBConnection` (`+ getInvoices(Criteria) : List`), faz-se `DBConnection` implementar `IDBConnection` e altera-se `InvoiceUpdateResponder` para depender de `IDBConnection`, permitindo injetar um fake nos testes.

Feathers aborda explicitamente a tensão estética dessas edições pré-teste (pp. 17–18): quebras conservadoras de dependência às vezes introduzem parâmetros extras ou divisões de classes que temporariamente deixam o código um pouco menos elegante. Em um destaque decisivo (p. 18), ele orienta: 'Quando você quebra dependências em código legado, frequentemente precisa suspender um pouco seu senso estético. Algumas dependências se rompem de forma limpa; outras acabam parecendo menos ideais do ponto de vista de design. São como pontos de incisão em cirurgia: pode ficar uma cicatriz no código após seu trabalho, mas tudo abaixo dela pode melhorar. Se depois você conseguir cobrir com testes o código ao redor do ponto onde quebrou a dependência, poderá cicatrizar essa marca também.'

### Princípio: Quebre Dependências Bloqueadoras de Forma Conservadora e Cicatrize as Marcas Sob Testes Verdes
- **Regra:** Quando bloqueado pelo Dilema do Código Legado, aplique as menores e mais conservadoras edições de quebra de dependências (como Extract Interface ou Primitivize Parameter) para colocar os testes de pé — adiando a limpeza estética até que testes cubram o ponto de incisão.
- **Por que vale:** Tentar fazer limpeza estética ideal antes de existirem testes arrisca regressões silenciosas; aceitar uma pequena cicatriz cirúrgica temporária compra feedback automatizado rápido que torna segura a refatoração profunda.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre a Figura 2.1 (InvoiceUpdateServlet, DBConnection, InvoiceUpdateResponder, Invoice) com pontos de mudança getResponseText() e getValue() (pp. 15–16).
- Define os quadros de Dependência e O Dilema do Código Legado na p. 16.
- Demonstra a quebra das duas dependências na Figura 2.2 usando Primitivize Parameter (385) (`List invoiceIDs`) e Extract Interface (362) (`IDBConnection`) (pp. 16–17).
- Apresenta a metáfora da incisão/cicatriz cirúrgica para suspender o perfeccionismo estético em edições conservadoras pré-teste (p. 18).

**Inferência:**
- Note um detalhe editorial visível na Figura 2.2 do PDF (p. 17): a caixa UML do construtor ainda lista `InvoiceUpdateServlet` junto de `List invoiceIDs`, embora a seta de retorno para `InvoiceUpdateServlet` tenha sido removida e o texto da p. 16 afirme passar `List invoiceIDs` em vez do servlet. Conhecer tanto a intenção do texto quanto o diagrama impresso evita confusão.

*A transformação em dois passos abaixo reproduz exatamente a refatoração de InvoiceUpdateResponder de Feathers nas pp. 15–17 (Figuras 2.1 -> 2.2).*

### Exemplo Prático (Criado): Cobrindo InvoiceUpdateResponder via Extract Interface e Primitivize Parameter (Exemplo do Livro, pp. 15–17)
- **Cenário:** Precisamos alterar InvoiceUpdateResponder.getResponseText() e Invoice.getValue(), mas InvoiceUpdateResponder exige instâncias reais de DBConnection e InvoiceUpdateServlet no construtor.
- **Implementação:** Aplique Extract Interface (362) para criar IDBConnection (+ getInvoices(Criteria) : List) implementada por DBConnection, e aplique Primitivize Parameter (385) para passar List invoiceIDs em vez de buscá-los em InvoiceUpdateServlet. Agora testes instanciam InvoiceUpdateResponder com um FakeDBConnection e uma lista em memória de IDs.

```text
// BEFORE (Fig 2.1): blocked by live DB + Servlet container
new InvoiceUpdateResponder(DBConnection db, InvoiceUpdateServlet servlet)

// AFTER (Fig 2.2): Extract Interface (362) + Primitivize Parameter (385)
public interface IDBConnection { List getInvoices(Criteria criteria); }
public class DBConnection implements IDBConnection { ... }
new InvoiceUpdateResponder(IDBConnection db, List invoiceIDs) // testable in <1ms with FakeDBConnection!
```

- **Resultado:** Rompe ambas as dependências bloqueadoras de forma conservadora sem exigir banco ou contêiner de servlet, destravando testes unitários rápidos em getResponseText().

### Como Aplicar
1. Tente instanciar a classe que contém seu ponto de mudança diretamente em um test harness unitário.
2. Liste cada dependência de construtor ou colaborador que exija banco, rede, GUI, contêiner de servlet ou estado complexo.
3. Aplique a técnica mais conservadora do Capítulo 25 (ex.: Extract Interface, Primitivize Parameter) para desacoplar cada bloqueador.
4. Escreva testes rápidos cobrindo o comportamento existente, faça a mudança funcional e só depois cicatrize eventuais marcas cirúrgicas temporárias.
- **Onde usar:** Sempre que uma classe legada não pode ser instanciada em teste unitário por causa de dependências concretas de infraestrutura ou contêiner.
- **Quando NÃO usar:** Não inicie reescritas amplas de 'arquitetura limpa' enquanto o código ainda estiver sem cobertura de testes.
- **Verificação:** A classe alvo instancia limpa em um teste unitário em memória abaixo de 10ms usando interface fake ou parâmetro primitivo.

### Trade-Offs e Erros Comuns
- **Incisão conservadora de quebra de dependência (cicatriz temporária) vs. redesenho imediato agressivo sem testes?** Redesenho agressivo sem testes parece mais bonito no início se você tiver sorte, mas carrega alto risco oculto de regressão; incisões conservadoras deixam pequenas cicatrizes temporárias fáceis de curar assim que os testes unitários ficam verdes.
- [Erro comum] Rejeitar uma quebra segura de dependência pré-teste em revisão de código apenas porque ela adiciona um parâmetro ou interface temporária para viabilizar testes.
- [Erro comum] Subir um banco de dados real ou contêiner HTTP de servlet apenas para testar lógica pura de formatação como getResponseText().

### Links
- [extends] **legacy-code/dependency-breaking-techniques**: O Capítulo 25 fornece a mecânica passo a passo exata de Extract Interface (p. 362) e Primitivize Parameter (p. 385) usadas nas Figuras 2.1–2.2.
- [extends] **legacy-code/class-into-test-harness**: O Capítulo 9 expande esse único exemplo de faturamento em sete casos diagnósticos completos de classes difíceis de instanciar.

- **Termos de busca:** test coverings InvoiceUpdateResponder InvoiceUpdateServlet DBConnection IDBConnection Invoice getResponseText getValue Legacy Code Dilemma Primitivize Parameter Extract Interface surgical scars suspend aesthetics

---

## §2.4 · O Algoritmo de Mudança em Código Legado em 5 Etapas, Estratégia Ilhas-para-Continentes e Mapa de Navegação do Livro (pp. 18–20)

> **Ideia simples:** Toda mudança em código legado segue cinco passos repetíveis: (1) Identificar pontos de mudança, (2) Encontrar pontos de teste, (3) Quebrar dependências, (4) Escrever testes e (5) Fazer as mudanças e refatorar. Executar esse ciclo a cada demanda de negócio faz 'ilhas testadas emergirem do oceano', crescerem em massas de terra e virarem continentes — usando 'passos de bebê' pragmáticos em vez de buscar perfeição mítica da noite para o dia.

Feathers codifica o loop operacional mestre do livro no Algoritmo de Mudança em Código Legado em 5 etapas (p. 18): 1. Identificar pontos de mudança. 2. Encontrar pontos de teste. 3. Quebrar dependências. 4. Escrever testes. 5. Fazer as mudanças e refatorar.

Em vez de congelar entregas de produto para uma reescrita big-bang, o objetivo diário é entregar valor funcional de negócio ENQUANTO se traz mais do sistema para cobertura de testes — terminando cada episódio de programação tanto com a nova funcionalidade quanto com seus testes. Feathers sintetiza o retorno de longo prazo em sua célebre metáfora geográfica (p. 18): 'Com o tempo, áreas testadas da base de código emergem como ilhas saindo do oceano. Trabalhar nessas ilhas fica muito mais fácil. Com o tempo, as ilhas viram grandes massas de terra. Por fim, você trabalhará em continentes de código coberto por testes.'

Em seguida, Feathers mapeia cada uma das 5 etapas diretamente aos capítulos de sintomas da Parte II e ao catálogo da Parte III (pp. 18–20): Etapa 1 (Identificar Pontos de Mudança, p. 18) depende sensivelmente da arquitetura — consulte Cap. 16 (Não Entendo o Código Bem o Suficiente) e Cap. 17 (Minha Aplicação Não Tem Estrutura). Etapa 2 (Encontrar Pontos de Teste, p. 19) define onde testar — consulte Cap. 11 (Raciocínio de Efeitos) e Cap. 12 (Pinch Points / Muitas Mudanças em Uma Área). Etapa 3 (Quebrar Dependências, p. 19) resolve os dois sintomas principais — dificuldade de instanciar objetos e de rodar métodos em test harnesses — apontando para Cap. 23 (Edição Segura Sem Testes), Cap. 9 (Classe no Harness), Cap. 10 (Método no Harness), Cap. 25 (Catálogo de Técnicas), Cap. 22 (Métodos Monstros) e Cap. 7 (Builds Lentos). Etapa 4 (Escrever Testes, p. 19) explica como testes em legado diferem de testes em código novo — consulte Cap. 13 (Testes de Caracterização). Etapa 5 (Fazer Mudanças e Refatorar, p. 20) defende TDD para novas funcionalidades (Cap. 8) e melhorias estruturais em 'passos de bebê' (Cap. 20 Classes Grandes, Cap. 21 Duplicação, Cap. 22 Métodos Monstros).

Feathers conclui calibrando o realismo da refatoração (p. 20): os capítulos de refatoração ensinam 'passos de bebê' — não como tornar o design ideal ou cheio de padrões da noite para o dia, mas como deixá-lo contextualmente 'melhor' (alguns passos mais fácil de manter do que antes). Mesmo melhorias mecânicas como dividir uma classe gigante geram impacto prático enorme.

### Princípio: Execute o Algoritmo de 5 Etapas a Cada Episódio para Expandir Ilhas Testadas em Continentes
- **Regra:** Execute Identificar Pontos de Mudança -> Encontrar Pontos de Teste -> Quebrar Dependências -> Escrever Testes -> Fazer Mudanças e Refatorar incrementalmente nas demandas ativas de negócio, sem esperar por uma sprint exclusiva de reescrita.
- **Por que vale:** Como as mudanças se concentram nas áreas ativas de negócio, vincular cobertura incremental e refatorações em passos de bebê às demandas reais concentra segurança exatamente onde futuras edições ocorrerão.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Enuncia as 5 etapas numeradas do Algoritmo de Mudança em Código Legado na p. 18.
- Introduz a metáfora das ilhas -> massas de terra -> continentes de código coberto por testes (p. 18).
- Fornece referências cruzadas exatas de capítulos para cada etapa: Etapa 1 (Caps. 16, 17), Etapa 2 (Caps. 11, 12), Etapa 3 (Caps. 23, 9, 10, 25, 22, 7), Etapa 4 (Cap. 13), Etapa 5 (Caps. 8, 20, 21, 22) (pp. 18–20).
- Enfatiza 'passos de bebê' rumo a um design contextualmente 'melhor' em vez de perfeição ideal repleta de padrões (p. 20).

**Inferência:**
- O algoritmo em 5 etapas serve naturalmente como máquina de estados rigorosa para agentes de IA modificando repositórios legados — impedindo refatorações especulativas sem verificação.

*O mapa de consulta abaixo codifica as referências cruzadas exatas de Feathers nas pp. 18–20 para cada etapa do Algoritmo de Mudança em Código Legado.*

### Exemplo Prático (Criado): O Algoritmo de Mudança em Código Legado em 5 Etapas e Mapa de Capítulos (pp. 18–20)
- **Cenário:** Um engenheiro recebe uma demanda para alterar um módulo legado pouco compreendido e sem testes e precisa saber qual capítulo do WELC consultar em cada fase.
- **Implementação:** Siga as 5 etapas de Feathers em ordem rigorosa, saltando para os capítulos mapeados das Partes II/III sempre que surgir um obstáculo.

```text
Step 1: Identify change points   -> Unclear code/structure? Ch. 16 (Comprehension), Ch. 17 (No Structure)
Step 2: Find test points         -> Where to test?          Ch. 11 (Effect Sketches), Ch. 12 (Pinch Points)
Step 3: Break dependencies       -> Safe edits: Ch. 23 | Class: Ch. 9 | Method: Ch. 10 | Monster: Ch. 22 | Slow build: Ch. 7 | Catalog: Ch. 25
Step 4: Write tests              -> What to assert?         Ch. 13 (Characterization Tests)
Step 5: Make changes & refactor  -> Feature: Ch. 8 (TDD) | Baby-step cleanup: Ch. 20 (Big Class), Ch. 21 (Duplication), Ch. 22 (Monsters)
```

- **Resultado:** Transforma uma demanda legada assustadora em cinco passos determinísticos e interligados que expandem ilhas testadas a cada sprint.

### Como Aplicar
1. Execute a Etapa 1 (Identificar pontos de mudança) e a Etapa 2 (Encontrar pontos de teste) antes de tocar no código de produção.
2. Execute a Etapa 3 (Quebrar dependências) de forma conservadora usando as regras de segurança do Cap. 23 e as técnicas do Cap. 25.
3. Execute a Etapa 4 (Escrever testes) para travar o comportamento atual e só então a Etapa 5 (Fazer mudanças via TDD e refatorar em passos de bebê).
- **Onde usar:** Toda solicitação de mudança não trivial em um sistema legado sem testes ou parcialmente testado.
- **Quando NÃO usar:** Não pule as Etapas 2–4 para ir direto à Etapa 5, salvo quando optar conscientemente por uma tática emergencial Sprout/Wrap do Capítulo 6 sob pressão extrema de prazo.
- **Verificação:** Ao final do episódio, existem tanto a mudança entregue QUANTO seus testes unitários automatizados, expandindo a ilha testada.

### Trade-Offs e Erros Comuns
- **Modernização incremental ilhas-para-continentes vs. pausar entregas para reescrita total?** Reescritas totais paralisam entregas de negócio e frequentemente falham em reproduzir anos de casos de borda ocultos; o ciclo ilhas-para-continentes entrega valor contínuo enquanto transforma áreas quentes em código de feedback rápido.
- [Erro comum] Tentar refatorar um subsistema legado inteiro até a 'perfeição cheia de padrões' antes de entregar uma pequena funcionalidade.
- [Erro comum] Terminar um episódio em legado entregando código novo sem adicionar nenhum teste novo à ilha.

### Links
- [prerequisite] **legacy-code/sensing-and-separation**: Os Capítulos 3 e 4 fornecem imediatamente os três conceitos centrais anunciados por Feathers na p. 20 — sensoriamento, separação e costuras — necessários para executar a Etapa 3 do algoritmo.
- [extends] **arch-hard-parts/pulling-apart-operational-data**: Complementa a decomposição incremental de monólitos do SAHP fornecendo o algoritmo de segurança em 5 etapas no nível de código necessário dentro de cada extração.

- **Termos de busca:** Legacy Code Change Algorithm 5 steps identify change points find test points break dependencies write tests make changes refactor islands landmasses continents baby steps

---

## Todas as 2 Figuras Inspecionadas (Redesenhos Originais)

### Figure 2.1 (p. 15, PDF 38) — Classes de Atualização de Faturas (Antes de Quebrar Dependências)
- **O que mostra:** Diagrama de classes UML mostrando InvoiceUpdateServlet (# execute(HttpServletRequest, HttpServletResponse), # buildUpdate()), DBConnection (+ getInvoices(Criteria) : List), InvoiceUpdateResponder (+ InvoiceUpdateResponder(DBConnection, InvoiceUpdateServlet), + update(), + getResponseText() : String) e Invoice (+ customer : String, + date : Date, + durationOfService : int, + Invoice(), + getValue() : int), com acoplamento bidirecional 1..1 entre Servlet e Responder, DBConnection criando Invoice, Responder referenciando DBConnection e * Invoices, e uma nota indicando getResponseText e getValue como pontos de mudança.
- **Como ler:** Comece pela nota amarela na base apontando para os dois pontos de mudança (getResponseText e getValue) e siga as setas laranja saindo de InvoiceUpdateResponder até DBConnection e InvoiceUpdateServlet — as duas dependências que bloqueiam a instanciação no test harness.
- **Insight:** Enquanto Invoice() instancia facilmente, InvoiceUpdateResponder não pode ser testado em isolamento até que suas dependências concretas em DBConnection e InvoiceUpdateServlet sejam quebradas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-2-1.svg

```text
[InvoiceUpdateServlet] <1---1> [InvoiceUpdateResponder] ---*---> [Invoice]
                                        |
                                        v
                                 [DBConnection] ---<<creates>>---> [Invoice]
Change points: InvoiceUpdateResponder.getResponseText() & Invoice.getValue()
```

### Figure 2.2 (p. 17, PDF 40) — Classes de Atualização de Faturas com Dependências Quebradas
- **O que mostra:** Diagrama de classes UML após aplicar Extract Interface (362) e Primitivize Parameter (385): InvoiceUpdateServlet ainda aponta em mão única (1) para InvoiceUpdateResponder, mas a seta reversa para o servlet é rompida passando List invoiceIDs; InvoiceUpdateResponder agora depende de «interface» IDBConnection (+ getInvoices(Criteria) : List), implementada pela classe concreta DBConnection por seta tracejada de realização.
- **Como ler:** Compare com a Figura 2.1: observe à esquerda a quebra da referência reversa (restou apenas uma seta descendente do Servlet para o Responder) e à direita a inserção de «interface» IDBConnection entre InvoiceUpdateResponder e DBConnection.
- **Insight:** Duas refatorações conservadoras e verificáveis pelo compilador — Extract Interface e Primitivize Parameter — destravam testes unitários rápidos, sem banco e sem servlet, para InvoiceUpdateResponder.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-2-2.svg

```text
[InvoiceUpdateServlet] ---1---> [InvoiceUpdateResponder(IDBConnection, List invoiceIDs)]
                                        |
                                        v
                               <<interface>> IDBConnection
                                        ^
                                        : (implements)
                                 [DBConnection]
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [CONFIRMS] Estudo Controlado Randomizado da METR (Jul 2025, arXiv:2507.09089): Desenvolvedores Experientes em Bases Maduras Foram 19% Mais Lentos com Ferramentas de IA do Início de 2025 Apesar de Esperarem +24% de Velocidade (2025-07-10)
- **Fonte primária:** https://arxiv.org/abs/2507.09089 (Joel Becker, Nate Rush, Elizabeth Barnes, David Rein (METR) · arXiv:2507.09089)
- **O que mudou:** Em um estudo controlado randomizado com 246 tarefas reais em repositórios maduros (>1M linhas), a METR mediu que mantenedores experientes usando ferramentas de IA levaram 19% MAIS tempo do que sem IA — mesmo acreditando depois terem ganhado 20% de velocidade. O atraso veio de contexto implícito oculto, revisão/correção de edições plausíveis da IA e verificação lenta em bases brownfield complexas.
- **Relação com o Cap. 5:** Confirma fortemente os Capítulos 2, 13 e 16: prova empiricamente na era da IA que gerar código mais rápido ('Editar e Rezar' a 100×!) NÃO resolve legado — sem harnesses unitários rápidos, costuras claras e compreensão sólida, gerar código rápido amplia o custo de revisão e depuração.
- **Ação prática:** Invista em testes de caracterização rápidos (<1s), costuras limpas e convenções explícitas ANTES de delegar mudanças em legado a agentes de IA — verificação empírica rápida é o que converte geração de IA em ganho real.
