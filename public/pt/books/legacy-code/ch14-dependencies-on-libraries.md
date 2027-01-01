# WELC Capítulo 14: Dependências de Bibliotecas Estão Me Matando

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 197–198 (PDF 220–221)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch14-dependencies-on-libraries
- **Cobertura do Ledger:** 1 extracted, 0 merged, 0 skipped (1/1 accounted; pending Step 4 blind exam)

> **Resumo direto:** Comprar ou adotar uma biblioteca externa ou de plataforma acelera a entrega inicial, mas espalhar chamadas diretas às classes da biblioteca por todo o código transforma 'nunca vamos trocá-la' em profecia autorrealizável — mesmo quando um fornecedor sobe royalties acima da margem de lucro. Pior: autores de bibliotecas que impõem restrições de produção via classes final/sealed, singletons (o Dilema da Instância Única) ou métodos não virtuais (o Dilema da Sobrescrita Restrita) esquecem que bom código roda tanto em produção QUANTO em testes; wrappers finos e convenções de código entregam o melhor dos dois mundos.

## §14.1 · Chamadas Diretas Espalhadas de Bibliotecas, Risco de Royalties de Fornecedores e Por Que Bom Código Roda em Produção e em Testes (p. 197)

> **Ideia simples:** Cada chamada direta a uma classe de biblioteca externa ou de plataforma (Java/Sun, .NET/Microsoft ou SDKs comerciais) é uma costura perdida. Quando um fornecedor comercial sobe royalties acima da margem de lucro, chamadas espalhadas transformam a troca de fornecedor em reescrita total. Quando fornecedores entregam classes `final`/`sealed` ou não virtuais sem interfaces, envolva-as em wrappers finos — e reclame com o fornecedor, pois bom código precisa rodar tanto em produção QUANTO em testes.

**Chamadas Espalhadas e o Caso Real do Aumento de Royalties (p. 197):** Reuso via bibliotecas comerciais ou de plataforma economiza tempo real, mas dependência excessiva aprisiona o time. Feathers relata um time real cujo fornecedor **elevou os royalties tanto que a aplicação deixou de dar lucro no mercado**, mas migrar para outro fornecedor era inviável porque arrancar chamadas diretas espalhadas equivaleria a reescrever o sistema inteiro. Regra em destaque (p. 197): **'Evite espalhar chamadas diretas a classes de bibliotecas no seu código. Você pode achar que nunca vai trocá-las, mas isso pode virar uma profecia autorrealizável.'**

**Costuras Perdidas em Bibliotecas de Plataforma e Fornecedores (p. 197):** Mesmo bibliotecas amplas de plataforma (Java/Sun, .NET/Microsoft) criam acoplamento: **cada uso direto de uma classe de biblioteca é um lugar onde você poderia ter tido uma costura.** Boas bibliotecas expõem interfaces para suas classes concretas; bibliotecas mal projetadas entregam classes `final` ou `sealed` ou métodos-chave não virtuais, bloqueando fakes em teste.

**Wrappers Finos, Cobrar Fornecedores e o Quadro Produção vs. Teste (p. 197):** A receita dupla de Feathers quando uma biblioteca trava testes é: (1) escreva um **wrapper fino** sobre as classes que precisa isolar E (2) **escreva ao fornecedor reclamando por dificultar seu desenvolvimento!** Quadro (p. 197): **'Autores de bibliotecas que usam recursos da linguagem para impor restrições de design muitas vezes cometem um erro. Esquecem que bom código roda em ambientes de produção e de teste. Restrições para o primeiro podem tornar o segundo quase impossível.'**

### Princípio: Confine Chamadas Diretas a Bibliotecas Externas Atrás de Costuras Próprias Finas
- **Regra:** Nunca espalhe chamadas diretas a bibliotecas comerciais ou classes sealed/final pelo código de domínio; isole-as em wrappers finos para manter trocas de fornecedor e substituição em testes locais.
- **Por que vale:** Bom código roda em dois ambientes — produção e testes; preservar costuras protege tanto a economia do negócio (reajustes de royalties) quanto a testabilidade unitária.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Relata o caso real de aumento de royalties em que chamadas diretas espalhadas tornaram trocar de fornecedor equivalente a reescrever tudo (p. 197).
- Alerta contra espalhar chamadas diretas ('profecia autorrealizável'), cita Sun/Java e Microsoft/.NET e recomenda wrappers finos mais cobrar fornecedores (p. 197).
- Afirma que autores de bibliotecas esquecem que bom código roda tanto em produção QUANTO em testes (p. 197).

**Inferência:**
- Mesmo que você nunca troque de fornecedor, envolver uma biblioteca externa já se paga de imediato ao criar costuras de objeto para testes unitários rápidos.

*O exemplo prático ilustra isolar um SDK comercial `final` (`VendorPdfEngine`) atrás de uma única interface controlada pelo projeto.*

### Exemplo Prático (Criado): Sobrevivendo a Aprisionamento de Royalties e Classes `final` de SDK com um Wrapper Fino
- **Cenário:** Um sistema de faturamento chama `VendorPdfEngine.getInstance().render(doc)` (singleton `final` de terceiros com métodos não virtuais) em 40 classes de domínio, travando testes e expondo o negócio a aumentos de licença.
- **Implementação:** Introduza uma interface fina `DocumentRenderer` sob seu controle e um único `VendorPdfRenderer` delegando a `VendorPdfEngine.getInstance()`. As classes de domínio recebem `DocumentRenderer`, testes injetam `FakeDocumentRenderer` e trocar de fornecedor altera apenas UMA classe.

```text
public interface DocumentRenderer { byte[] render(InvoiceDoc doc); }
public class VendorPdfRenderer implements DocumentRenderer {
    public byte[] render(InvoiceDoc doc) {
        return VendorPdfEngine.getInstance().render(doc); // Isolates vendor + Once Dilemma
    }
}
// Tests pass FakeDocumentRenderer; swapping vendor replaces only VendorPdfRenderer.
```

- **Resultado:** Restaura costuras de teste unitário imediatamente e impede que aumentos de royalties forcem reescrita da aplicação.

### Como Aplicar
1. Audite bibliotecas de terceiros e plataforma antes da adoção buscando interfaces vs. travas `final`/`sealed`/não virtuais.
2. Confine chamadas do fornecedor atrás de wrappers finos próprios em vez de espalhar chamadas diretas pela lógica de negócio.
3. Envie feedback direto aos fornecedores cujas travas pensadas só para produção destroem a testabilidade unitária.
- **Onde usar:** Qualquer SDK comercial, framework de plataforma (Java/.NET) ou biblioteca compartilhada fechada chamada frequentemente pelo domínio.
- **Quando NÃO usar:** Não envolva primitivas ou coleções estáveis e sem efeitos colaterais da linguagem (`List`, `String`, `Map`) que não atrapalham testes nem geram aprisionamento.
- **Verificação:** Nenhuma classe de domínio importa diretamente tipos `final`/singleton do fornecedor; todas as chamadas passam por interfaces finas do projeto.

### Trade-Offs e Erros Comuns
- **Chamadas diretas à biblioteca por toda parte vs. wrapper fino próprio?** Chamadas diretas economizam poucas linhas no primeiro dia, mas abrem mão de costuras de teste e transformam troca de fornecedor em reescrita; um wrapper fino adiciona indireção mínima protegendo testabilidade e independência.
- [Erro comum] Espalhar chamadas diretas a uma biblioteca comercial pela base sob a premissa 'nunca vamos trocá-la'.
- [Erro comum] Aceitar classes `final`/`sealed` de fornecedores diretamente na lógica de domínio sem isolá-las atrás de uma costura fina própria.

### Links
- [extends] **legacy-code/application-all-api-calls**: O Capítulo 15 fornece os dois padrões concretos (`Skin and Wrap the API` vs. `Responsibility-Based Extraction`) para resgatar bases já tomadas por chamadas de bibliotecas.
- [relates-to] **legacy-code/method-into-test-harness**: O caso 'Helpful Language Feature' do Capítulo 10 (`HttpFileCollection`/`HttpPostedFile` `sealed`) demonstra exatamente o problema de bibliotecas bloqueando testes generalizado no Capítulo 14.

- **Termos de busca:** Dependencies on Libraries vendor royalties rewrite self-fulfilling prophecy Java Sun .NET Microsoft final sealed non-virtual thin wrapper give vendor grief production and test environments

---

## §14.2 · O Dilema da Instância Única (Once Dilemma), o Dilema da Sobrescrita Restrita (Restricted Override Dilemma) e Convenções Acima de Travas da Linguagem (p. 198)

> **Ideia simples:** Dois dilemas nomeados expõem o choque entre regras de produção travadas na linguagem e testabilidade: o **Once Dilemma** (um singleton de terceiros que você não pode editar obriga o uso de wrapper porque `Introduce Static Setter` não existe ali) e o **Restricted Override Dilemma** (travar métodos como não virtuais bloqueia sensoriamento e separação, enquanto times em Smalltalk, Java e C++ pragmático obtêm o melhor dos dois mundos tratando métodos públicos como não virtuais em produção e sobrescrevendo-os seletivamente em testes).

**O Dilema da Instância Única — Once Dilemma (p. 198):** Existe uma tensão profunda entre recursos da linguagem que impõem regras de design e o que é preciso para testar. No **dilema da instância única (once dilemma)**, uma biblioteca assume que só existirá uma instância de uma classe no sistema (singleton em código que você não possui). Diferente de singletons próprios, você **não** pode aplicar `Introduce Static Setter (372)` nem outras técnicas de quebra de singleton — restando apenas **envolver o singleton em um wrapper**.

**O Dilema da Sobrescrita Restrita Entre Linguagens OO (p. 198):** Linguagens OO divergem fortemente quanto a sobrescrita: tudo virtual (Smalltalk), virtual por padrão salvo trava (Java `final`) ou não virtual por padrão exigindo `virtual` explícito (C++/C#). Travar o máximo de métodos como não virtuais torna sensoriamento e separação dolorosos nos testes. Ainda assim, Feathers destaca que ótimo software de produção é escrito rotineiramente em **Smalltalk** (onde não existem métodos não virtuais), em **Java** (onde quase ninguém marca métodos como `final`) e em **C++** sem travar tudo como não virtual.

**Convenções de Código vs. Palavras-Chave Restritivas (p. 198):** A síntese prática de Feathers entrega o melhor dos dois mundos: **finja que o método público é não virtual em produção, sobrescrevendo-o seletivamente em testes.** Quadro final (p. 198): **'Às vezes usar uma convenção de código é tão bom quanto usar um recurso restritivo da linguagem. Pense no que seus testes precisam.'**

### Princípio: Prefira Convenções de Equipe a Travas Restritivas `final`/`sealed`/Não Virtuais no Seu Próprio Código
- **Regra:** Envolva singletons de terceiros que você não pode alterar (Once Dilemma) e, nas suas próprias classes, mantenha métodos sobrescrevíveis por convenção de equipe (trate como não virtuais em produção, sobrescreva seletivamente em testes) em vez de travá-los com palavras-chave da linguagem (Restricted Override Dilemma).
- **Por que vale:** Smalltalk, Java e C++ pragmático provam que convenções preservam invariantes de produção sem destruir costuras de `Subclass and Override Method` nos testes.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Nomeia o 'once dilemma': singletons de bibliotecas externas impedem `Introduce Static Setter (372)`, deixando o wrapper como única saída (p. 198).
- Nomeia o 'restricted override dilemma', compara Smalltalk, Java e C++ e recomenda fingir que métodos públicos são não virtuais em produção enquanto os sobrescreve seletivamente em testes (p. 198).
- Encerra com o quadro: 'Às vezes usar uma convenção de código é tão bom quanto usar um recurso restritivo da linguagem. Pense no que seus testes precisam.' (p. 198).

**Inferência:**
- Em C++/C#, adotar `virtual` (ou não-`sealed`) por convenção em métodos de costura evita obrigar chamadores a construir wrappers pesados sobre bibliotecas internas próprias.

*O exemplo em C++ contrasta uma trava não virtual que bloqueia `Subclass and Override Method` com uma costura `virtual` regida por convenção de produção.*

### Exemplo Prático (Criado): Resolvendo o Dilema da Sobrescrita Restrita em C++ com Costura Virtual + Convenção de Produção
- **Cenário:** Um componente interno de cobrança em C++ declara `bool postCharge(Money)` como não virtual para desencorajar herança em produção, bloqueando acidentalmente `TestingBillingService` de simular a chamada de rede em testes unitários.
- **Implementação:** Marque `postCharge` como `virtual` com convenção clara da equipe (`// Seam for testing; do not override in production`), tratando-o como não virtual em produção e sobrescrevendo-o facilmente nos testes.

```text
class BillingService {
public:
    virtual ~BillingService() = default;
    // Convention: treat as non-virtual in production; override only in TestingBillingService
    virtual bool postCharge(const Money& amount);
};
class TestingBillingService : public BillingService {
public:
    bool postCharge(const Money& amount) override { lastCharged = amount; return true; }
    Money lastCharged;
};
```

- **Resultado:** Elimina atrito nos testes sem abrir mão da disciplina de design em produção.

### Como Aplicar
1. Ao enfrentar um singleton de terceiros (Once Dilemma), envolva-o em uma interface própria em vez de tentar injetar setters estáticos em código que não é seu.
2. Nas suas próprias bibliotecas (C++/C#/Java), mantenha métodos de costura `virtual`/não-`final` e documente regras de não sobrescrita em produção como convenções de equipe.
3. Revise PRs buscando travas desnecessárias `final`/`sealed`/não virtuais que impeçam `Subclass and Override Method`.
- **Onde usar:** Bibliotecas compartilhadas internas, classes de serviço em C++/C#/Java e singletons de terceiros encontrados ao montar testes de legado.
- **Quando NÃO usar:** Não exponha chamadas virtuais inseguras dentro de construtores (onde vtables derivadas ainda não estão inicializadas em C++) nem em primitivas de segurança críticas.
- **Verificação:** Classes da equipe suportam `Subclass and Override Method` sem excesso de wrappers, e singletons fechados de bibliotecas ficam isolados atrás de wrappers finos.

### Trade-Offs e Erros Comuns
- **Recursos restritivos da linguagem (`final`/`sealed`/não virtual/singleton privado) vs. convenções de código?** Travas da linguagem impõem regras de produção em tempo de compilação mas aleijam ambientes de teste; convenções (tratar métodos como não virtuais em produção e sobrescrever em testes) preservam segurança e testabilidade.
- [Erro comum] Tornar todo método não virtual ou toda classe `sealed`/`final` por padrão sem pensar no que os testes unitários precisam para sensoriamento e separação.
- [Erro comum] Achar que um singleton de biblioteca externa pode ser quebrado com `Introduce Static Setter` em vez de reconhecer o Once Dilemma e envolvê-lo em um wrapper.

### Links
- [relates-to] **legacy-code/class-into-test-harness**: O `Introduce Static Setter (372)` do Capítulo 9 resolve singletons próprios, enquanto o Once Dilemma do Capítulo 14 explica por que singletons de bibliotecas fechadas obrigam wrappers.

- **Termos de busca:** once dilemma library singleton Introduce Static Setter restricted override dilemma Smalltalk Java C++ C# virtual non-virtual final sealed pretend non-virtual in production override in tests coding convention

---

## Todas as 0 Figuras Inspecionadas (Redesenhos Originais)
