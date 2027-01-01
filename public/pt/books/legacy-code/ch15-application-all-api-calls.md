# WELC Capítulo 15: Minha Aplicação É Só Chamadas de API

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 199–208 (PDF 222–231)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch15-application-all-api-calls
- **Cobertura do Ledger:** 2 extracted, 0 merged, 0 skipped (2/2 accounted; pending Step 4 blind exam)

> **Resumo direto:** Aplicações construídas em torno de APIs de plataforma ou fornecedores (J2EE, .NET, JavaMail) começam enganosamente simples ('só chamando alguns métodos') e endurecem em colchas de retalhos intestáveis onde pistas de design somem e você não é dono da API para renomear ou estender. Quase todo sistema cheio de API esconde um núcleo computacional — como as quatro responsabilidades de `MailingListServer` (`ListDriver`, `MailReceiver`, `MailForwarder`, `MailSender`) separadas por `MessageProcessor` e `MailService` (Figura 15.1). Saia desse bloqueio com duas estratégias complementares — `Skin and Wrap the API` (APIs pequenas, isolamento total) ou `Extração Baseada em Responsabilidades` (APIs complexas como `Session` `final` do JavaMail com apoio de ferramentas) — ou combine ambas em um wrapper fino de teste mais uma fachada de domínio.

## §15.1 · Por Que Sistemas Cheios de API São Mais Difíceis Que Código Próprio e Como Encontrar o Núcleo Computacional (`MailingListServer`, Figura 15.1) (pp. 199–205)

> **Ideia simples:** Aplicações cheias de API são mais difíceis de refatorar que sistemas legados próprios por dois motivos: tudo o que aparece são chamadas de API (escondendo pistas de design) e você não controla a API para renomear ou adicionar métodos. Encare a aplicação (`MailingListServer`) como 'um grande objeto', escreva um resumo curto do seu núcleo computacional e separe suas quatro responsabilidades ocultas (`ListDriver`, `MailReceiver`, `MailForwarder`, `MailSender`) atrás de duas interfaces estreitas (`MessageProcessor` e `MailService`, Figura 15.1).

**Construir vs. Comprar/Adotar e Por Que Sistemas Cheios de API São Mais Difíceis (p. 199):** Times que adotam bibliotecas comerciais, open source ou plataformas (J2EE, .NET) pulam testes no início achando que 'só chamam alguns métodos simples'. Quando o código vira uma colcha intestável, dois fatores o tornam pior que código próprio: (1) **cegueira estrutural** — tudo o que se vê são chamadas de API, apagando pistas de design; (2) **falta de posse da API** — não podemos renomear interfaces/classes/métodos nem adicionar métodos auxiliares às classes da biblioteca.

**Anatomia do `MailingListServer` (pp. 200–203):** Feathers percorre um `MailingListServer` monolítico de ~130 linhas em JavaMail (`SUBJECT_MARKER = "[list]"`, `LOOP_HEADER = "X-Loop"`, 8 argumentos CLI, `HostInformation`, `FileRoster("roster.txt")`, POP3 `Session`/`Store`/`Folder("INBOX")`, `Thread.sleep`, `FetchProfile` com `ENVELOPE`/`FLAGS`/`"X-Mailer"`, encaminhamento `MimeMessage`, SMTP `Transport`, `Flags.Flag.DELETED`). À primeira vista parece só código burocrático de JavaMail, mas esconde um núcleo computacional real.

**Revelando as 4 Responsabilidades e Camadas Arquiteturais (Figura 15.1, pp. 203–205):** Resumir em poucas frases o que o programa faz revela **4 responsabilidades distintas (p. 203)**:
1. Receber mensagens recebidas e injetá-las -> `MailReceiver` (preso ao JavaMail).
2. Enviar mensagens -> `MailSender` (preso ao JavaMail).
3. Montar novas mensagens encaminhadas com base no roster, marcador de assunto e cabeçalhos anti-loop -> `MailForwarder` (usa o tipo `Message` do JavaMail, mas testável com mensagens dummy + `FakeMailSender`).
4. Dormir periodicamente e acordar para checar e-mail -> `ListDriver` (thread totalmente independente de e-mail!).
Introduzir duas interfaces estreitas — `MessageProcessor` e `MailService` (Figura 15.1) — cria camadas em que o núcleo (`MailForwarder`) roda sob teste. Atalho mental de Feathers (p. 205): imagine a aplicação inteira como **'um único grande objeto'** e aplique as heurísticas de separação do Capítulo 20!

### Princípio: Trate uma Aplicação Dominada por API Como 'Um Grande Objeto' e Descasque Seu Núcleo Computacional
- **Regra:** Escreva um resumo em 3 frases simples do que a aplicação cheia de API faz para identificar responsabilidades de domínio ocultas e separe I/O de transporte/API da lógica de domínio e agendamento atrás de interfaces estreitas.
- **Por que vale:** Quase todo monólito dominado por API ainda contém lógica real de domínio (`MailForwarder`) e orquestração (`ListDriver`) que se tornam testáveis assim que separadas das chamadas de transporte.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Apresenta os 2 motivos pelos quais sistemas cheios de API são mais difíceis que código próprio (cegueira estrutural + falta de posse da API) (p. 199).
- Percorre `MailingListServer` em JavaMail -> 4 responsabilidades -> Figura 15.1 (`ListDriver`, `MailReceiver`, `MessageProcessor`, `MailForwarder`, `MailService`, `MailSender`) e a dica de 'um grande objeto' do Cap. 20 (pp. 200–205).

**Inferência:**
- Mesmo após extrair `MailForwarder`, manter o tipo `Message` do JavaMail como dado evita encapsulamento prematuro enquanto `FakeMailSender` quebra o efeito colateral real de rede SMTP.

*O esquema resume exatamente a decomposição em 4 classes e 2 interfaces de `MailingListServer` feita por Feathers (pp. 203–204).*

### Exemplo Prático (Criado): Decompondo `MailingListServer` Monolítico em 4 Responsabilidades + 2 Costuras (Figura 15.1, pp. 203–204)
- **Cenário:** Uma única classe `MailingListServer` de 130 linhas mistura parsing de CLI, polling com `Thread.sleep`, busca POP3 com `Store`/`Folder`, regras de encaminhamento de assunto/anti-loop e envio SMTP com `Transport.sendMessage`.
- **Implementação:** Separe agendamento (`ListDriver`), entrada POP3 (`MailReceiver`), encaminhamento de domínio (`MailForwarder` implementando `MessageProcessor`) e saída SMTP (`MailSender` implementando `MailService`).

```text
// 4 Responsibilities + 2 Seam Interfaces (Figure 15.1):
// 1. ListDriver       -> polling/sleep loop (mail-independent)
// 2. MailReceiver     -> POP3 Store/Folder intake -> calls MessageProcessor
// 3. MailForwarder    -> implements MessageProcessor; roster/subject/X-Loop rules -> calls MailService
// 4. MailSender       -> implements MailService; SMTP Session/Transport output
// Tests invoke MailForwarder directly with dummy Message + FakeMailSender!
```

- **Resultado:** Revela camadas arquiteturais limpas e permite rodar regras de encaminhamento em testes unitários de milissegundos sem servidores POP3/SMTP.

### Como Aplicar
1. Escreva um resumo curto em linguagem simples do que a aplicação cheia de API faz para expor seu núcleo computacional.
2. Trate o script/classe monolítica como 'um grande objeto' e liste suas responsabilidades distintas (separando I/O de API da transformação de domínio e agendamento).
3. Esboce as interfaces-alvo (`MessageProcessor`, `MailService`) antes de escolher como cortar fisicamente a fronteira da API.
- **Onde usar:** Aplicações de integração J2EE/.NET/SDK cloud/mensageria onde a lógica de negócio está enterrada em chamadas espessas de API.
- **Quando NÃO usar:** Não invente classes de domínio artificiais para scripts triviais de 10 linhas que não possuem ramificações nem lógica de negócio.
- **Verificação:** A transformação de domínio (`MailForwarder`) e o agendamento (`ListDriver`) estão claramente separados das classes de transporte do fornecedor (`MailReceiver`, `MailSender`).

### Trade-Offs e Erros Comuns
- **Envolver tipos de dado da API (`Message`) imediatamente vs. mantê-los como parâmetros no núcleo extraído?** Manter objetos de dados passivos (`Message`) em `MailForwarder` enquanto substitui serviços ativos de I/O (`MailService`) coloca testes no ar muito mais rápido; envolva o tipo de dado depois só se independência do fornecedor virar prioridade.
- [Erro comum] Pular testes em uma aplicação cheia de API dizendo 'são só algumas chamadas simples' até ela virar um monólito intestável.
- [Erro comum] Assumir que uma aplicação dominada por API não tem núcleo computacional separável e desistir de isolar regras de domínio (`MailForwarder`) e agendamento (`ListDriver`).

### Links
- [extends] **legacy-code/big-class-responsibilities**: Aplica as heurísticas de separação de responsabilidades do Capítulo 20 tratando toda a aplicação cheia de API como 'um único grande objeto' (p. 205).

- **Termos de busca:** My Application Is All API Calls build buy borrow MailingListServer JavaMail ListDriver MailReceiver MessageProcessor MailForwarder MailService MailSender FakeMailSender computational core one big object

---

## §15.2 · Escolhendo Entre `Skin and Wrap the API` e `Extração Baseada em Responsabilidades` (`MailSender`) + Wrapper Híbrido em Duas Camadas (pp. 205–208)

> **Ideia simples:** Duas estratégias complementares quebram o acoplamento de API: **`Skin and Wrap the API`** espelha uma API pequena com interfaces/wrappers finos (usando `Preserve Signatures`) para isolar totalmente bibliotecas externas, enquanto **`Extração Baseada em Responsabilidades`** extrai classes de domínio de alto nível (`MailSender`) diretamente quando a API é complexa (como `Session` `final` -> `Transport` no JavaMail) e há suporte seguro de extração. Muitos times combinam ambas — um wrapper fino de testabilidade sob um wrapper de alto nível mais limpo.

**Abordagem 1 — `Skin and Wrap the API` (pp. 205, 207):** Crie interfaces espelhando de perto a API (`Preserve Signatures`, p. 312) e wrappers delegando à API real, usando fakes nos testes. Elimina dependências diretas da biblioteca (deixando apenas uma fina camada de delegação sem teste). **Por que `MailingListServer` é mau candidato (p. 205):** JavaMail é complexo E `Session` é **`final` em Java** (não permite subclasse) além de fabricar `Transport` (`Session.getDefaultInstance(...).getTransport("smtp")`) — embora sem ferramentas de refatoração ainda possa ser o caminho mais seguro. **Melhor quando (pp. 206–207):** (a) API relativamente pequena; (b) deseja separação total de biblioteca externa (Cap. 14); (c) não há testes nem como testar pela API.

**Abordagem 2 — `Extração Baseada em Responsabilidades` (pp. 206–207):** Identifique responsabilidades de alto nível e extraia métodos/classes diretamente — ex.: `MailSender(HostInformation, Roster)` com `public void sendMessage(Message)` e `private Session getSMTPSession()`. **Melhor quando (p. 207):** (a) a API é mais complexa; (b) há ferramenta segura de `Extract Method` ou confiança para extrair à mão. **Trade-off (p. 207):** parte da sua própria lógica pode ir junto com o código de API e ficar fora dos testes.

**Padrão Híbrido em Duas Camadas (p. 207):** Feathers destaca que as duas abordagens não são mutuamente exclusivas: muitos times combinam um **wrapper fino** em torno da API crua para testabilidade sob um **wrapper de responsabilidades de alto nível** oferecendo uma interface de domínio mais limpa para a aplicação.

### Princípio: Alinhe a Estratégia de Isolamento à Complexidade da API e às Ferramentas — ou Combine Ambos os Wrappers
- **Regra:** Use Skin and Wrap the API para APIs pequenas que exigem isolamento total (ou sem ferramentas seguras de refatoração); use Extração Baseada em Responsabilidades para APIs complexas com extração segura; combine ambos quando precisar de testabilidade total E fachada limpa de domínio.
- **Por que vale:** Escolher a técnica errada desperdiça esforço — fazer skinning de um SDK gigante cheio de `final` trava o avanço, enquanto extração grossa sem testes arrisca regressões silenciosas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Define `Skin and Wrap the API` com `Preserve Signatures (312)` e explica por que a complexidade do JavaMail + `Session` `final` tornam `MailingListServer` mau candidato a skinning (pp. 205, 207).
- Percorre `Responsibility-Based Extraction` produzindo `MailSender` + `getSMTPSession()`, lista os critérios exatos das duas abordagens e recomenda o wrapper híbrido em duas camadas (pp. 206–207).

**Inferência:**
- O híbrido em duas camadas corresponde diretamente à arquitetura hexagonal moderna: um adaptador fino espelhando o SDK externo sob uma porta orientada ao domínio.

*O código reproduz exatamente a Extração Baseada em Responsabilidades `MailSender` da p. 206 de Feathers.*

### Exemplo Prático (Criado): Extração Baseada em Responsabilidades de `MailSender` a Partir de `MailingListServer` (p. 206)
- **Cenário:** `MailingListServer.doMessage()` mistura marcação de assunto, cabeçalhos anti-loop, filtro de roster e chamadas cruas de SMTP `Session`/`Transport` (`Session` é `final`, dificultando skinning direto).
- **Implementação:** Extraia a responsabilidade de envio SMTP para `MailSender implements MailService` com `sendMessage(Message)` e `getSMTPSession()` privado, permitindo testar `MailForwarder` com `FakeMailSender`.

```text
public class MailSender implements MailService {
    private HostInformation host;
    private Roster roster;
    public MailSender(HostInformation host, Roster roster) { this.host = host; this.roster = roster; }
    public void sendMessage(Message message) throws Exception {
        Transport transport = getSMTPSession().getTransport("smtp");
        transport.connect(host.smtpHost, host.smtpUser, host.smtpPassword);
        transport.sendMessage(message, roster.getAddresses());
    }
    private Session getSMTPSession() {
        Properties props = new Properties();
        props.put("mail.smtp.host", host.smtpHost);
        return Session.getDefaultInstance(props, null);
    }
}
```

- **Resultado:** Remove o transporte SMTP real da lógica de encaminhamento para que `MailForwarder` rode em JUnit contra `FakeMailSender`.

### Como Aplicar
1. Avalie tamanho da superfície da API, cadeias `final`/factory, metas de independência de fornecedor e se há `Extract Method` automatizado seguro.
2. Escolha `Skin and Wrap the API` (`Preserve Signatures`) para APIs pequenas ou isolamento total, OU `Extração Baseada em Responsabilidades` para APIs complexas como JavaMail.
3. Se a classe de responsabilidade extraída ainda misturar lógica relevante com chamadas de API, coloque um wrapper fino de testabilidade sob ela (híbrido em duas camadas).
- **Onde usar:** Qualquer fronteira onde código legado chama SDKs complexos de fornecedores (JavaMail, JDBC, clientes cloud, brokers) ou bibliotecas menores.
- **Quando NÃO usar:** Evite fazer skinning manual de uma API imensa com cadeias `final` (`Session` -> `Transport`) quando a Extração Baseada em Responsabilidades isola a fronteira em uma interface limpa.
- **Verificação:** Classes de domínio chamam apenas interfaces do projeto (`MailService`) e passam em testes unitários com fakes em memória (`FakeMailSender`) sem acionar serviços externos.

### Trade-Offs e Erros Comuns
- **Skin and Wrap the API vs. Extração Baseada em Responsabilidades?** Skin and Wrap exige mais código mas remove 100% das dependências diretas e maximiza cobertura (deixando só delegação fina sem teste); Extração por Responsabilidades domina APIs complexas mais rápido com interfaces mais limpas, arriscando deixar parte da lógica dentro do wrapper de API.
- [Erro comum] Tentar espelhar todas as classes de um SDK gigante cheio de `final` via Skin and Wrap quando uma interface de responsabilidade de 1 método (`MailService`) resolve.
- [Erro comum] Aplicar Extração Baseada em Responsabilidades às cegas sem ferramentas seguras nem testes quando uma API pequena poderia ser encapsulada com `Preserve Signatures`.

### Links
- [extends] **legacy-code/dependencies-on-libraries**: Operacionaliza o alerta do Capítulo 14 contra chamadas espalhadas e travas `final`/singleton em dois padrões concretos de refatoração.

- **Termos de busca:** Skin and Wrap the API Responsibility-Based Extraction MailSender getSMTPSession final Session Preserve Signatures two-layer hybrid wrapper API complexity selection criteria

---

## Todas as 1 Figuras Inspecionadas (Redesenhos Originais)

### Figure 15.1 (p. 204, PDF 227) — Um Servidor de Lista de Discussão Melhor (4 Classes + 2 Interfaces)
- **O que mostra:** Diagrama UML em camadas dividindo `MailingListServer` em 4 classes concretas e 2 interfaces: `ListDriver (+ run(), - sleep(), - checkForMail())` -> `MailReceiver (+ checkForMail(), - processMessages(Message[]))` -> `«interface» MessageProcessor (+ processMessages(Message))` <-.- `MailForwarder (+ processMessage(Message), - createForwardMessage(Message) : Message)` -> `«interface» MailService (+ sendMessage(Message))` <-.- `MailSender (+ sendMessage(Message))`.
- **Como ler:** Siga o fluxo do topo esquerdo `ListDriver` -> `MailReceiver` -> `MessageProcessor` (`MailForwarder`) -> `MailService` (`MailSender`): as duas interfaces verdes isolam `MailForwarder` para os testes injetarem `FakeMailSender`.
- **Insight:** Quebrar um monólito cheio de API em quatro classes focadas separadas por duas interfaces estreitas cria camadas arquiteturais naturais e isola o núcleo testável.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-15-1.svg

```text
[ListDriver] -> [MailReceiver] -> <<interface>> MessageProcessor
                                             ^
                                             : (implements)
<<interface>> MailService <--- [MailForwarder]
        ^
        : (implements)
  [MailSender]
```
