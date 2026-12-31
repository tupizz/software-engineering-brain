# ART-42 · Como o Notion lida com edição concorrente usando CRDTs

> Como o Notion substituiu sobrescritas Last-Write-Wins em blocos por CRDTs de sequência RGA, âncoras de rich text Peritext e text slices entre blocos com search labels — processando milhões de operações CRDT por minuto.

- **Autor / Organização:** Angelique Nehmzow, Emma Guo, Fabricio Pontes Harsich, Stephan Boyer · Notion
- **Publicado em:** 2026-09-18
- **Trilha:** Prática de Engenharia
- **Fonte Original:** https://www.notion.com/blog/how-notion-handles-concurrent-editing-with-crdts
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/notion-concurrent-editing-crdts
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 12/15 extracted (3 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Até julho de 2025, o Notion processava atualizações de texto em blocos com semântica Last-Write-Wins (LWW), descartando silenciosamente edições concorrentes no mesmo bloco — risco amplificado por times grandes e pelo Modo Offline. Resolver isso em uma arquitetura de um registro de banco por bloco exigiu mesclar não só caracteres e formatação rich text, mas também edições cujos caracteres-alvo mudaram para outro registro durante uma divisão concorrente de bloco.
- **Público-alvo:** Engenheiros staff/principal, desenvolvedores de editores colaborativos, arquitetos de dados distribuídos e engenheiros de backend construindo aplicações multiplayer offline-first ou com colaboração humano+agente sobre bancos relacionais baseados em blocos.
- **Argumento central:** CRDTs clássicos (RGA para caracteres, Peritext para anotações rich text) resolvem a convergência em um único texto, mas editores reais baseados em blocos com um registro de banco por bloco falham em divisões concorrentes se não desacoplarem a linhagem lógica do texto do armazenamento físico — usando text slices, text instances estáveis e search labels binários compactos com busca por prefixo para rotear edições entre blocos divididos sem explosão de leituras no banco.
- **Progressão:** O artigo avança do modo de falha por sobrescrita LWW (e risco do Modo Offline), para os fundamentos da árvore de caracteres RGA (origens, relógios de Lamport, tombstones, compressão por run-length), para anotações rich text com Peritext (âncoras extensíveis vs. não extensíveis), para o modelo próprio do Notion de divisão entre blocos (text slices, text slice trees, text instances, search labels L/R e codificação compacta 5× no Postgres), encerrando com a escala em produção desde julho de 2025 e os próximos recursos viabilizados.

### Como Explicar para Humanos

Pense em uma página do Notion como um fichário de cartões guardados em gavetas separadas do banco de dados. Antes de 2025, se duas pessoas editavam o mesmo cartão, quem salvava por último jogava fora o texto da outra. RGA + Peritext transformaram cada cartão em uma árvore genealógica de letras e formatações que se funde sem perda — e quando alguém rasga um cartão ao meio com Enter enquanto um colega ainda escreve na metade de baixo, o Notion dá a cada metade um endereço binário (`L`, `R`, `RL`, `RR`) para que as palavras do colega encontrem a gaveta certa sem precisar abrir 100 gavetas.

### Como Operacionalizar em LLMs

Aplique esta arquitetura ao projetar edição colaborativa sem conflitos sobre documentos particionados por registro: use RGA com IDs (session_id, lamport_clock), tombstones e codificação por run-length contíguo para texto; use âncoras de fronteira Peritext (`before` próximo item para estilos extensíveis como negrito, `after` último item para anotações não extensíveis como hiperlinks) gravadas apenas no primeiro item; desacople divisões entre registros usando text instances imutáveis, text slice trees locais ao bloco e search labels L/R consultados por prefixo em codificação relacional compacta para evitar amplificação de leitura O(splits) no banco.

## Princípios Centrais

- **LWW por Registro Falha Quando Edições Colidem ou Ficam Offline:** Registros granulares no banco (uma linha por bloco) só mascaram perdas do Last-Write-Wins enquanto usuários editam blocos diferentes; edição concorrente no mesmo bloco e Modo Offline exigem fusão determinística por CRDT em nível de caractere.
- **Preserve Origens Deletadas e Desempate de Forma Determinística:** CRDTs de sequência mantêm nós deletados como tombstones para que inserções em trânsito ou offline nunca percam seus ponteiros de origem, e ordenam irmãos concorrentes na mesma origem pelo maior relógio de Lamport primeiro com ID de sessão único como desempate.
- **Codifique a Extensibilidade da Formatação Diretamente nas Âncoras de Fronteira:** Em CRDTs de rich text com Peritext, ancorar o fim de uma anotação `before` o próximo item torna-a naturalmente extensível (negrito), enquanto ancorar `after` o último item incluído impede que a digitação seguinte herde o estilo (hiperlinks).
- **Desacople a Linhagem Lógica do Texto dos Registros Mutáveis de Bloco:** Quando uma divisão de bloco move caracteres entre registros do banco, as operações precisam apontar para uma text instance imutável em vez de um ID de bloco mutável — usando search labels binários com busca por prefixo para limitar a amplificação de leitura.

---

## 1. De Sobrescritas Last-Write-Wins em Blocos para CRDTs de Sequência RGA

- **Seção original:** Introduction & An intro to CRDTs
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/notion-concurrent-editing-crdts#rga-sequence-crdt-foundations

> **Em linguagem simples:** Antes de 2025, o Notion parecia colaborativo apenas porque blocos diferentes viviam em registros separados do banco; editar o mesmo bloco simultaneamente — ou offline — descartava o trabalho de um usuário via Last-Write-Wins. O Notion substituiu isso por um CRDT em árvore de caracteres RGA com IDs de relógio de Lamport, tombstones, ordenação determinística na mesma origem e compressão por run-length contíguo.

### Teoria Completa e Raciocínio

Até julho de 2025, o Notion não era verdadeiramente colaborativo no texto dentro de um mesmo bloco. Páginas pareciam colaborativas porque são compostas por vários blocos armazenados em registros separados no banco de dados — assim, pessoas editando blocos distintos não se sobrescreviam. Porém, quando dois colaboradores (Emma e Charlie) alteravam simultaneamente o mesmo bloco a partir da Versão 1 (`"Build things"`) para a Versão 2 (`"Build cool things"` e `"Build things quickly"`), o servidor aplicava cada atualização conforme chegava sob Last-Write-Wins (LWW), descartando completamente a escrita anterior. Com times de centenas ou milhares de pessoas — e especialmente com o Modo Offline, em que edições offline reconectam após outros modificarem os mesmos blocos — a perda de dados por LWW tornou-se inaceitável.

Para fundir edições simultâneas de forma determinística entre cópias locais sem perder alterações, o Notion adotou um Conflict-free Replicated Data Type (CRDT) baseado no Replicated Growable Array (RGA). Os autores registram uma ressalva importante sobre semântica: evitar perda de edições nem sempre preserva perfeitamente a intenção exata de cada colaborador (se Emma quisesse que o texto fosse *exatamente* `"Build cool things"`, a fusão para `"Build cool things quickly"` não atende a esse objetivo), embora em documentos mais longos, onde as pessoas alteram trechos mais distantes, CRDTs preservem bem a intenção.

Estruturalmente, o RGA do Notion modela o texto como uma árvore contendo todos os caracteres já inseridos, inicializada com nós sentinela `start` e `end`. Cada nó é um "text item" com ID único e estável, e operações de inserção ou exclusão referenciam IDs existentes chamados "origins" (por exemplo, inserir `'c'` após o espaço `A@6`, onde `A@1..A@12` formam `"Build things"`). Cada ID combina um **session ID** (único por sessão de cliente, sem colisão entre clientes) com um **relógio de Lamport** (timestamp lógico crescente atualizado a partir do maior relógio observado pelo cliente). Quando duas inserções concorrentes apontam para a mesma origem — como `E@18` e `C@13` após `A@12` — o Notion ordena deterministicamente o **timestamp lógico mais recente (maior) primeiro**, usando o **session ID como desempate**, garantindo que `18 > 13` sempre posicione `E@18` antes de `C@13`.

Dois mecanismos práticos tornam essa árvore RGA segura e compacta em produção. Primeiro, exclusões nunca removem fisicamente os nós da árvore; elas marcam o item como removido mantendo-o como **tombstone**, pois operações em trânsito ou offline ainda podem depender dos IDs dos caracteres deletados como origem. Segundo, em vez de dar um ID individual para cada caractere, o Notion aproveita que pessoas digitam palavras em sequências contínuas: atribui um único ID a um **bloco contíguo de caracteres (run)** da mesma sessão e relógio de Lamport e guarda o **comprimento do run (run length)**, reduzindo drasticamente o custo da árvore e dos tombstones.

### Princípio e Regra

- **Convergência Determinística via Origens Imutáveis e Compressão de Runs:** Substitua Last-Write-Wins em registros de texto compartilhados por um CRDT de sequência RGA usando IDs `(sessionId, lamportClock)`, retenção de tombstones para origens deletadas, ordenação de irmãos pelo maior relógio primeiro e codificação por run-length contíguo. *(IDs de origem imutáveis e tombstones garantem que operações fora de ordem ou offline sempre encontrem seu pai exato de inserção, a ordenação por Lamport+sessão garante convergência idêntica em todas as réplicas e o agrupamento por run-length mantém memória e disco sob controle.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Até 2025, o Notion processava atualizações de bloco com Last-Write-Wins (LWW); páginas pareciam colaborativas sobretudo porque blocos separados eram registros distintos no banco, mas edições concorrentes no mesmo bloco e o Modo Offline causavam perda total de alterações.
- CRDTs garantem que edições não sejam perdidas via fusão determinística, embora a intenção exata de cada colaborador nem sempre seja preservada em edições muito próximas (funciona melhor em partes distantes de documentos longos).
- Usa um CRDT de sequência baseado em Replicated Growable Array (RGA): uma árvore de 'text items' referenciando 'origins', inicializada com itens `start` e `end`.
- IDs combinam session ID e relógio de Lamport (ex.: `A@1`, espaço em `A@6`, Emma inserindo `'c'` após `A@6`, Charlie inserindo `'quickly'` após `A@12`); irmãos na mesma origem são ordenados com o maior relógio de Lamport primeiro (`E@18` antes de `C@13` após `A@12`), usando session ID como desempate.
- Itens deletados permanecem na árvore como 'tombstones' para que operações em trânsito ou offline que referenciam seus IDs continuem aplicáveis; a eficiência de armazenamento melhora atribuindo um único ID + run length a sequências contíguas de caracteres da mesma sessão e relógio de Lamport.

**O que inferimos para engenharia:**
- Com compressão por run-length ativa, uma inserção ou exclusão no meio de um run (ex.: offset 3 de um run de 6 caracteres `A@7..A@12`) precisa dividir deterministicamente o nó em dois sub-runs (`A@7..A@9` e `A@10..A@12`) preservando os IDs lógicos exatos de cada caractere.
- Como tombstones crescem monotonicamente em documentos de longa vida, sistemas RGA em produção dependem de coalescer runs deletados adjacentes (e, eventualmente, coleta de lixo baseada em vetores de versão ou snapshots apenas quando clientes offline já sincronizaram) para conter o crescimento de memória.

*A implementação em TypeScript de nó RGA com runs e comparador determinístico de irmãos abaixo é uma criação pedagógica original modelando ordenação sessão+Lamport, tombstones e divisão de runs do Notion.*

### Exemplo Prático (Exemplo Criado para Ensino): Árvore RGA Comprimida por Runs com Ordenação Determinística Lamport+Sessão

- **Cenário:** Dois clientes inserem concorrentemente `'!'` (`E@18`) e `' quickly'` (`C@13`) após a origem `A@12` (`'s'`), enquanto um terceiro cliente offline deleta `'cool '` (`E@13..E@17`). Toda réplica precisa convergir exatamente para a mesma string independentemente da ordem de chegada na rede.
- **Implementação:** Armazene cada sequência contígua como um único nó identificado por `(session, clock)` mais `length`, divida um run apenas quando uma operação mirar um offset interno, marque exclusões com `deleted: true` (tombstone) e ordene filhos com a mesma origem por `clock` decrescente e `session` como desempate determinístico.

```text
type ItemId = { session: string; clock: number };

interface RunNode {
  id: ItemId;          // Starting ID of the contiguous run (e.g., E@13)
  origin: ItemId;      // Parent item ID this run was inserted after (e.g., A@6)
  text: string;        // Contiguous characters (length === run length)
  deleted: boolean;    // Tombstone flag: never physically delete
  children: RunNode[]; // Sorted: highest Lamport clock first, session tie-breaker
}

function compareSameOrigin(a: RunNode, b: RunNode): number {
  if (a.id.clock !== b.id.clock) return b.id.clock - a.id.clock; // Higher clock first (E@18 before C@13)
  return b.id.session.localeCompare(a.id.session);               // Deterministic session tie-breaker
}

function renderTree(node: RunNode, out: string[] = []): string {
  if (!node.deleted) out.push(node.text);
  for (const child of node.children) renderTree(child, out);
  return out.join('');
}
```

- **Resultado:** Independentemente de `E@18`, `C@13` ou a exclusão offline chegar primeiro, toda réplica posiciona deterministicamente `E@18` antes de `C@13`, retém `E@13..E@17` como um único nó tombstone de run e renderiza exatamente o mesmo texto convergido.

### Como Aplicar Passo a Passo

1. Audite cada entidade editável do sistema em busca de sobrescritas LWW — especialmente qualquer modelo que terá filas offline ou escritas concorrentes de múltiplos usuários/agentes.
2. Atribua IDs globalmente únicos `(sessionId, lamportClock)` a cada run de texto inserido e mantenha nós sentinela `start`/`end` para que inserções nas bordas não exijam tratamento especial de pai nulo.
3. Implemente exclusões estritamente como tombstones (`deleted = true`) enquanto clientes offline ou operações em trânsito puderem referenciar esses IDs como origem.
4. Comprima digitação contígua da mesma sessão em nós com run-length e divida runs deterministicamente apenas quando um offset interno for referenciado por inserção, exclusão ou âncora de anotação.

- **Onde usar:** Editores colaborativos, campos de notas/comentários com suporte offline, canvases multiplayer com rich text e workspaces compartilhados por humanos e agentes de IA.
- **Quando evitar:** Logs append-only de escritor único, livros-razão financeiros estritamente transacionais que exigem rejeição serializada de conflito em vez de fusão otimista, ou campos atômicos curtos (como enums de status) onde LWW ou lock otimista por versão é semanticamente mais claro.
- **Verificação:** Execute um fuzz test baseado em propriedades embaralhando 1.000+ inserções concorrentes, divisões internas de runs e exclusões offline em 3+ réplicas simuladas e garanta convergência byte a byte idêntica em todas as permutações de entrega.

### Trade-Offs

- **Manter nós deletados como tombstones vs. coletar lixo imediatamente dos caracteres deletados?** Reter tombstones garante que operações offline e em trânsito que apontam para origens deletadas nunca corrompam nem descartem edições, ao custo de metadados crescentes — o que o Notion mitiga com compressão de runs contíguos.
- **Fusão automática por CRDT vs. Last-Write-Wins ou diálogos manuais de conflito?** CRDTs eliminam perda silenciosa de dados e permitem sincronização offline sem atrito, mas ocasionalmente podem gerar frases combinadas não intencionais quando duas pessoas editam exatamente a mesma frase ao mesmo tempo — um trade-off vantajoso em documentos longos.

### Erros Comuns e Anti-Padrões

- Assumir que um banco com uma linha por bloco já torna o editor 'colaborativo o suficiente' sob LWW — deixando edições no mesmo bloco e reconexões offline expostas a sobrescritas silenciosas.
- Usar timestamps de relógio físico (wall-clock) em vez de relógios de Lamport + IDs únicos de sessão para ordenar inserções concorrentes, quebrando o determinismo com desvio de relógio nos clientes.
- Armazenar um objeto e ID separados na memória para cada tecla digitada sem compressão por run-length, inflando memória e armazenamento em uma ordem de grandeza.

### Conexões no Cérebro

- **[updates] arch-hard-parts** (data-ownership-distributed-transactions): Mostra como CRDTs RGA alcançam convergência determinística entre réplicas distribuídas sem locks centralizados nem transações distribuídas.
- **[updates] pragmatic-programmer** (concurrency): Estende os princípios de concorrência do Cap. 6 de PRAG para replicação otimista multi-master usando relógios de Lamport e origens imutáveis de itens.

---

## 2. Formatação Rich Text Sem Conflitos com Âncoras de Fronteira Peritext

- **Seção original:** Supporting rich text
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/notion-concurrent-editing-crdts#peritext-rich-text-annotations

> **Em linguagem simples:** Editores rich text precisam fundir formatações concorrentes (como negrito + itálico) e controlar se digitar na borda de um estilo herda essa formatação. O Notion usa operações de anotação Peritext ancoradas `before` ou `after` as fronteiras de text items — tornando negrito extensível (`before` próximo item) e hiperlinks não extensíveis (`after` último item) — gravadas apenas no primeiro item do trecho.

### Teoria Completa e Raciocínio

Documentos no Notion dependem intensamente de formatação rich text — negrito, itálico, hiperlinks e menções a páginas — logo a convergência de caracteres puros resolve apenas metade do problema. Quando Charlie aplica **negrito** à Versão 3 (`"Build cool things quickly"`) no exato instante em que Emma aplica *itálico*, a Versão 5 mesclada precisa preservar deterministicamente **ambas** as anotações em vez de deixar um estilo sobrescrever o outro.

Para isso, o Notion introduziu operações de anotação de rich text baseadas no algoritmo **Peritext**. Em vez de mutar flags de estilo em cada caractere durante a edição, a árvore CRDT armazena operações explícitas de adição e remoção de anotações sobre text items, aplicando essas anotações ao percorrer/parsear a árvore para renderização.

A elegância do Peritext está em como ele define os **pontos de âncora** `start` e `end` de um trecho formatado: cada âncora fica posicionada **logo antes (`before`)** ou **logo depois (`after`)** da fronteira de um text item específico. No exemplo inspecionado do Notion colocando `"cool things"` em negrito dentro de `"Build cool things quickly"` (`A@1..A@6` = `"Build "`, `E@13..E@17` = `"cool "`, `A@7..A@12` = `"things"`, `C@13..C@20` = `" quickly"`), o intervalo de negrito ancora `start` **antes de `E@13`** e `end` **antes de `C@13`**. Como negrito é uma anotação **extensível**, ancorar o fim *antes de `C@13`* garante que qualquer texto novo digitado logo após `A@12` (`'s'`) caia dentro do intervalo (depois de `A@12` e antes de `C@13`) e herde negrito automaticamente.

Em contraste, um **hiperlink** é uma anotação **não extensível**: quando alguém digita logo após o `'s'` de um `"cool things"` com link, o texto seguinte NÃO deve virar parte do link. O Peritext resolve isso sem gambiarras de interface apenas posicionando a âncora final do hiperlink **depois de `A@12`** em vez de antes de `C@13`, fazendo com que qualquer inserção após `A@12` caia fora do intervalo anotado. Por fim, para suportar anotações sobrepostas de forma limpa sem duplicar metadados em todos os caracteres de um trecho, cada text item guarda um **array de operações de anotação**, e toda anotação que abrange vários itens é armazenada **apenas no primeiro item**, usando seu intervalo de IDs para identificar o restante.

### Princípio e Regra

- **Semântica de Lado da Âncora + Armazenamento Apenas no Primeiro Item:** Modele formatação rich text como operações Peritext de adição/remoção cujas âncoras `before`/`after` codificam diretamente a extensibilidade, anexadas em arrays apenas no text item inicial de cada trecho. *(Codificar o comportamento de expandir-vs-parar nas âncoras de fronteira elimina heurísticas divergentes de cursor entre clientes concorrentes, enquanto gravar anotações multi-item apenas no primeiro item evita amplificação de escrita O(tamanho do trecho).)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O rich text do Notion inclui negrito, itálico, hiperlinks e menções a páginas; negrito (Charlie) e itálico (Emma) concorrentes na Versão 3 convergem na Versão 5 contendo ambos.
- Rich text usa operações baseadas no algoritmo Peritext: árvores CRDT guardam operações de adicionar/remover anotações nos text items e as aplicam ao parsear a árvore.
- `start` e `end` definem pontos de âncora logo antes ou logo depois da fronteira de um text item; colocar `'cool things'` em negrito ancora de `before E@13` até `before C@13`.
- Anotações extensíveis (como negrito) ancoram o fim `before` o item seguinte (`C@13`) para que texto digitado após `A@12` herde negrito; anotações não extensíveis (como hiperlinks) ancoram o fim `after` o último item incluído (`A@12`) para que texto digitado após `'s'` não vire link.
- Cada text item pode guardar um array de operações de anotação para sobreposições; uma anotação abrangendo vários itens grava sua operação apenas no primeiro item, e o intervalo de IDs identifica o resto.

**O que inferimos para engenharia:**
- Como anotações multi-item ficam armazenadas apenas no primeiro item do trecho, dividir um bloco *no meio* de uma anotação ativa exige cuidado para que o parser do segundo bloco saiba quais anotações continuam abertas — carregando o estado aberto entre slices ou reancorando marcas ativas na borda da divisão.
- Guardar operações de adicionar/remover anotações com timestamps de Lamport permite resolver deterministicamente `add(bold)` e `remove(bold)` concorrentes sobre intervalos sobrepostos durante a travessia da árvore sem mutar nós históricos de caracteres.

*O esquema de anotação Peritext e o trecho de resolução de fronteiras abaixo são um blueprint pedagógico original modelando âncoras extensíveis (`before C@13`) vs. não extensíveis (`after A@12`) e armazenamento no primeiro item.*

### Exemplo Prático (Exemplo Criado para Ensino): Âncoras Peritext: Negrito Extensível vs. Hiperlink Não Extensível

- **Cenário:** Um usuário formata `'cool things'` (`E@13..A@12`) tanto em negrito quanto como hiperlink, e um colaborador insere concorrentemente `'!'` logo após `A@12` (`'s'`). O `'!'` deve ficar em negrito, mas NÃO deve herdar o hiperlink.
- **Implementação:** Anexe ambas as operações de anotação ao array no primeiro text item (`E@13`). Defina a âncora final do negrito como `{ side: 'before', itemId: 'C@13' }` e a do hiperlink como `{ side: 'after', itemId: 'A@12' }`. Durante o parse da esquerda para a direita, abra/feche cada anotação exatamente no lado da fronteira especificado.

```text
type BoundarySide = 'before' | 'after';
interface Anchor { side: BoundarySide; itemId: string }

interface AnnotationOp {
  opId: string;           // e.g. 'C@21' (Lamport-ordered for add/remove conflicts)
  action: 'add' | 'remove';
  markType: 'bold' | 'italic' | 'link' | 'mention';
  payload?: string;       // URL for 'link', pageId for 'mention'
  start: Anchor;
  end: Anchor;
}

// Stored ONLY on first item E@13's `annotations[]` array:
const boldOp: AnnotationOp = {
  opId: 'C@21', action: 'add', markType: 'bold',
  start: { side: 'before', itemId: 'E@13' },
  end:   { side: 'before', itemId: 'C@13' } // Extendable: insert after A@12 stays BEFORE C@13 -> BOLD
};

const linkOp: AnnotationOp = {
  opId: 'E@22', action: 'add', markType: 'link', payload: 'https://notion.so',
  start: { side: 'before', itemId: 'E@13' },
  end:   { side: 'after',  itemId: 'A@12' } // Non-extendable: insert after A@12 lands AFTER end -> UNLINKED
};
```

- **Resultado:** O parse da árvore convergida renderiza automaticamente `'cool things!'` em negrito enquanto encerra o hiperlink exatamente após `'s'`, sem duplicar metadados de estilo por caractere.

### Como Aplicar Passo a Passo

1. Classifique cada marca rich text do seu schema como **extensível** (negrito, itálico, sublinhado, código, cor de texto) ou **não extensível** (hiperlinks, comentários inline, menções de página/usuário).
2. Ancore marcas extensíveis com `end = before(proximoItem)` (usando o sentinela `end` se o trecho chegar ao fim do bloco) e marcas não extensíveis com `end = after(ultimoItemIncluido)`.
3. Armazene cada operação de anotação multi-item em um array apenas no seu text item inicial, resolvendo trechos ativos em uma única travessia linear da árvore na renderização.
4. Garanta que itens marcados como tombstone continuem sendo alvos válidos de âncora para que fronteiras de formatação não se desloquem quando um caractere de borda for deletado concorrentemente.

- **Onde usar:** Qualquer editor colaborativo de rich text que suporte formatação inline sobreposta, links, menções ou comentários junto com digitação concorrente.
- **Quando evitar:** Editores de texto puro ou apenas código-fonte Markdown onde os marcadores de formatação (`**`, `[](url)`) são caracteres comuns já tratados pelo CRDT de sequência simples.
- **Verificação:** Escreva testes determinísticos de concorrência cobrindo: (1) negrito + itálico concorrentes sobre intervalos sobrepostos, (2) digitar no fim do negrito (deve estender), (3) digitar no fim de um hiperlink (não deve estender) e (4) deletar o caractere de borda enquanto uma inserção concorrente chega ao lado dele.

### Trade-Offs

- **Armazenar operação de anotação multi-item só no primeiro item vs. marcar cada caractere do trecho?** Armazenar só no primeiro item mantém escritas de anotação O(1) independentemente do tamanho do trecho e evita inchaço de metadados, ao custo de resolver intervalos abertos sequencialmente na travessia da árvore (e tratar com cuidado divisões de bloco no meio de um trecho).
- **Âncoras de fronteira Peritext vs. armazenar tags Markdown/HTML inline na árvore de caracteres?** Tokens de formatação inline quebram facilmente sob sobreposições concorrentes (gerando tags desbalanceadas ou sintaxe corrompida), enquanto anotações Peritext sempre produzem formatação sobreposta válida independentemente da ordem de chegada das operações.

### Erros Comuns e Anti-Padrões

- Usar a mesma regra de âncora final para todas as anotações — prendendo novas frases digitadas dentro de um hiperlink ou perdendo o negrito no meio da digitação.
- Armazenar formatação como atributos mutáveis por caractere sobrescritos por LWW, descartando o itálico de um colaborador quando outro ativa negrito concorrentemente.
- Indexar intervalos de anotação por offsets numéricos de string (ex.: `start: 6, end: 17`) em vez de IDs estáveis de itens CRDT, fazendo a formatação deslizar sempre que edições concorrentes mudam as posições dos caracteres.

### Conexões no Cérebro

- **[confirms] philosophy-design** (define-errors-out-of-existence): Confirma o princípio de Ousterhout: escolher âncoras `before` vs. `after` elimina estruturalmente o caso de borda da extensibilidade em vez de remendá-lo com lógica frágil de cursor.
- **[confirms] philosophy-design** (designing-for-performance): Gravar operações de anotação multi-item apenas no primeiro item mantém os payloads compactos e evita amplificação de escrita O(N) em parágrafos longos formatados.

---

## 3. Divisão Concorrente de Blocos com Text Slices, Text Instances e Search Labels

- **Seção original:** Splitting text concurrently
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/notion-concurrent-editing-crdts#concurrent-block-splits-text-slices

> **Em linguagem simples:** Quando Emma aperta Enter para dividir o Bloco A em Bloco A e Bloco B enquanto Charlie adiciona texto ao final do Bloco A, a origem de Charlie agora vive em outro registro do banco. O Notion resolve isso envolvendo itens em 'text slices' móveis agrupados sob uma 'text instance' estável, roteando edições por um mapeamento instância-para-bloco e usando busca por prefixo em 'search labels' `L`/`R` compactos para evitar fan-out de 100 blocos no banco.

### Teoria Completa e Raciocínio

O desafio prático mais difícil da reescrita com CRDTs no Notion veio da arquitetura de armazenamento baseada em blocos, onde cada bloco é um registro separado no banco de dados. Apertar Enter no meio do Bloco A (`"Build things"`) cria um novo Bloco B e move `"things"` para ele. Se Emma fizer essa divisão concorrentemente enquanto Charlie adiciona `" quickly"` ao Bloco A, e a divisão de Emma chegar primeiro, a inserção de Charlie referencia uma origem (`"s"`) que não está mais no registro do Bloco A — ela precisa cair no Bloco B para produzir Bloco A = `"Build"` e Bloco B = `"things quickly"`.

Para rastrear texto que se move entre registros do banco sem quebrar ponteiros de origem, o Notion criou três abstrações componíveis. Primeiro, os text items de um bloco vivem dentro de uma **text slice** (cada bloco começa com uma slice vazia); dividir o Bloco A parte sua text slice em duas e move a metade direita para o Bloco B. Segundo, todas as slices presentes em um bloco formam uma **text slice tree** — que pode conter slices originadas de blocos diferentes (por exemplo, após merges) — e reconstruir a árvore entrega o texto do bloco. Terceiro, toda slice pertence permanentemente a uma **text instance**, um agrupamento conceitual de linhagem identificado pelo ID do bloco que criou a slice inicial. As operações referenciam o **ID estável da text instance** em vez do ID mutável do bloco, e o Notion mantém um mapeamento `text_instance <-> block` atualizado sempre que um bloco recebe uma slice de uma nova instância.

Essa indireção garante correção — após a divisão de Emma, a instância `A` aponta tanto para o Bloco A quanto para o Bloco B, permitindo que a operação de Charlie carregue ambos e encontre a slice-alvo movida. Porém, ela cria um gargalo severo de amplificação de leitura: sem busca direta por slice, dividir um bloco **99 vezes** gera **100 blocos** contendo slices da mesma text instance. Inserir um único caractere em uma slice obrigaria o servidor a buscar todos os **100 blocos** e percorrer todas as 100 árvores de slices!

O Notion resolveu esse fan-out com **search labels**. Toda slice começa com label vazio (`""`), e cada divisão binária anexa `L` à metade esquerda e `R` à metade direita (dividir `"Build things"` rotula `"Build"` como `L` e `"things"` como `R`; dividir `"things"` em `"thing"` e `"s"` gera `RL` e `RR`). Guardar os search labels no mapeamento `text_instance <-> block` e incluí-los nas operações dos clientes permite consultar apenas blocos cujo label **começa com** o label da operação (por exemplo, consultar instância `A` com prefixo `R` lê 1 bloco em vez de 2). A busca por prefixo — e não igualdade exata — é crucial para segurança concorrente: se Charlie escreve em `R` enquanto Emma divide `R` em `RL` e `RR`, o prefixo `R` ainda casa com `RR` e encontra a slice movida. No Postgres em produção, o Notion não armazena strings ASCII literais como `'LRL'` nem roda `label LIKE 'LR%'`; usa uma **codificação compacta que melhora a eficiência de armazenamento em cinco vezes (5×)**. Por fim, os autores observam (ressalvando explicitamente que ainda não validaram isso) que essa abordagem pode ajudar outros editores baseados em nós, como ProseMirror com Yjs, que modelam divisões como deleção no primeiro nó mais inserção no segundo — correndo o risco de deixar edições concorrentes presas no nó original.

### Princípio e Regra

- **IDs Estáveis de Linhagem + Caminhos Binários de Divisão Indexados por Prefixo:** Enderece operações CRDT entre registros pelo ID imutável da text instance mais o último caminho binário de divisão conhecido pelo cliente (`L`/`R`), e consulte o índice instância-para-registro por prefixo (`starts with`) usando codificação compacta. *(IDs estáveis de instância desacoplam edições de movimentações físicas entre blocos, caminhos binários podam blocos irmãos irrelevantes de O(N) para O(1) no caso comum, e a busca por prefixo continua correta quando divisões concorrentes alongam o caminho-alvo.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Apertar Enter divide um bloco em dois registros separados no banco; se Emma divide o Bloco A (`'Build things'`) após `'Build'` enquanto Charlie adiciona `' quickly'` concorrentemente, a edição de Charlie precisa cair no Bloco B (`'things quickly'`).
- Introduz quatro conceitos: 'text slice' (dividida em duas e movida no Enter), 'text slice tree' (slices de um bloco, possivelmente de múltiplos blocos de origem), 'text instance' (agrupamento estável com o ID do bloco original) e o mapeamento `text_instance <-> block`.
- Limitação de escala sem labels: dividir um bloco 99 vezes gera 100 blocos para uma única text instance, forçando o servidor a buscar todos os 100 blocos e percorrer suas árvores de slices para inserir um único caractere.
- 'Search labels' começam vazios e anexam `L` ou `R` a cada divisão (`L`/`R`, depois `RL`/`RR` ao dividir `'things'` em `'thing'` e `'s'`); consultas no mapeamento usam busca por prefixo ('starts with') em vez de igualdade exata para que edições em `R` ainda alcancem `RL`/`RR` divididos concorrentemente.
- No Postgres, o Notion não armazena literalmente `'LRL'` nem roda `label LIKE 'LR%'`; em vez disso usa uma codificação compacta que melhora a eficiência de armazenamento em cinco vezes (5×).
- Comparação não validada: os autores suspeitam que isso ajude outros editores baseados em nós como ProseMirror com Yjs, onde divisões são modeladas como exclusão no primeiro bloco + inserção no segundo, fazendo edições concorrentes ficarem no nó original.

**O que inferimos para engenharia:**
- Um ganho de armazenamento de 5× sobre strings ASCII `'L'`/`'R'` (1 byte = 8 bits por passo de divisão) é consistente com empacotar 1 bit por passo binário mais cabeçalho de comprimento — ou usar chave `bytea`/intervalo lexicograficamente ordenável (ex.: range scan em B-tree `label >= prefix_lo AND label < prefix_hi`) para o Postgres atender consultas por prefixo diretamente no índice B-tree sem overhead de LIKE.
- Quando dois blocos são fundidos depois (apertando Backspace no início do Bloco B), a text slice tree do bloco simplesmente anexa a slice recebida sem reescrever sua text instance nem seu search label — preservando o roteamento para edições offline atrasadas que ainda miram a slice pré-merge.

*O schema PostgreSQL e o exemplo de roteamento por faixa de prefixo empacotado em bits abaixo são uma criação original ilustrando como o mapeamento `text_instance <-> block` e os search labels por prefixo do Notion evitam fan-out de 100 blocos.*

### Exemplo Prático (Exemplo Criado para Ensino): Índice `text_instance <-> block` Roteado por Prefixo com Labels Binários Compactos

- **Cenário:** O Bloco A foi dividido 99 vezes em 100 linhas separadas no Postgres, e Emma acabou de dividir a slice `R` (`'things'`) em `RL` (`'thing'`) e `RR` (`'s'`). O cliente ligeiramente defasado de Charlie envia uma inserção mirando instância `A`, search label conhecido `R` e origem `A@12` (`'s'`).
- **Implementação:** Represente cada caminho binário (`L`=0, `R`=1) como uma chave compacta empacotada em bits/lexicográfica com limites de faixa B-tree `[prefix_lo, prefix_hi)` em `(text_instance_id, encoded_label)`. Consultar com o prefixo `R` de Charlie retorna apenas os 2 blocos candidatos (`RL`, `RR`) em vez de todos os 100 blocos, localizando a origem `A@12` dentro de `RR`.

```text
-- Conceptual mapping table (production uses compact 5x encoding instead of ASCII 'L'/'R')
CREATE TABLE text_instance_blocks (
  text_instance_id UUID NOT NULL,
  label_key        BYTEA NOT NULL, -- compact bit-packed encoding of L/R split path
  block_id         UUID NOT NULL,
  PRIMARY KEY (text_instance_id, label_key, block_id)
);

-- Routing Charlie's op: { instance: 'A', label: 'R', origin: 'A@12', insert: ' quickly' }
-- Prefix range query on B-tree index (safe under concurrent R -> RL / RR split):
SELECT DISTINCT block_id
FROM text_instance_blocks
WHERE text_instance_id = $1
  AND label_key >= $prefix_lo   -- encoded start of 'R'
  AND label_key <  $prefix_hi;  -- encoded exclusive upper bound of 'R*'

-- Result: fetches ONLY blocks holding RL and RR (2 rows) instead of 100 rows!
-- Server scans those 2 text slice trees -> finds origin A@12 in RR -> inserts in Block C.
```

- **Resultado:** Elimina a amplificação de leitura O(splits) em edições em regime estacionário (buscando 1 bloco quando atualizado, ou apenas a pequena subárvore dividida concorrentemente quando defasado) mantendo 100% de correção sob divisões concorrentes.

### Como Aplicar Passo a Passo

1. Separe a identidade lógica do texto (`text_instance_id`) da identidade física de armazenamento (`block_id`) sempre que uma ação do usuário puder mover texto entre registros do banco.
2. Modele o conteúdo de cada bloco como uma árvore de `text slices` para que um bloco possa conter slices descendentes de múltiplos blocos de origem após divisões e fusões.
3. Atribua a cada slice um caminho binário de divisão (`""` -> `L`/`R` -> `RL`/`RR`), indexe `(text_instance_id, encoded_label, block_id)` e inclua o search label da slice em toda mutação do cliente.
4. Consulte sempre a tabela de mapeamento por **prefixo** (`starts with` / range scan em B-tree) em vez de igualdade exata, e codifique labels de forma compacta em bits para evitar inchaço de strings em índices relacionais.

- **Onde usar:** Editores baseados em blocos, outliners, híbridos de Kanban/documentos ou bancos hierárquicos onde o texto é persistido em linhas/documentos separados por bloco e usuários podem dividir ou fundir blocos concorrentemente.
- **Quando evitar:** Editores de documento em blob único (onde o documento inteiro vive dentro de um único registro CRDT), pois dividir um parágrafo nunca atravessa uma fronteira de registro no banco.
- **Verificação:** Simule 99 divisões sequenciais do Bloco A mais uma inserção concorrente referenciando o label pré-divisão `R`; confirme que edições atualizadas buscam 1 bloco, edições defasadas contra `R` buscam apenas descendentes `R*`, e o texto inserido cai no bloco pós-divisão exato.

### Trade-Offs

- **Linhagem entre blocos com text slices vs. divisão por deletar-e-reinserir do ProseMirror/Yjs?** Deletar-e-reinserir é mais simples porque cada bloco continua sendo uma sequência isolada, mas edições concorrentes na metade movida podem ficar presas no bloco original. As text slices do Notion preservam a intenção do usuário através da divisão ao custo de manter um índice de roteamento instância-bloco e search labels.
- **Search labels compactos em bits vs. strings ASCII literais `'LRL'` com `LIKE 'LR%'`?** Labels ASCII literais são triviais de inspecionar em logs SQL, mas desperdiçam 5× mais espaço em índices Postgres (especialmente em documentos muito divididos); codificação compacta adiciona lógica de encode/decode na aplicação em troca de redução de 5× no armazenamento e páginas de índice mais densas.

### Erros Comuns e Anti-Padrões

- Consultar o mapeamento `text_instance <-> block` por igualdade exata do search label (`label = 'R'`) — o que descarta ou falha ao rotear edições sempre que uma divisão concorrente transforma `R` em `RL` e `RR`.
- Endereçar operações pelo `block_id` mutável em vez do `text_instance_id` imutável, fazendo edições concorrentes com divisões por Enter falharem com erro de origem ausente ou caírem no parágrafo errado.
- Colocar em produção um mapeamento `text_instance <-> block` sem search labels — expondo o backend a leituras O(N) de blocos em documentos muito divididos (99 divisões → 100 buscas de bloco por tecla).

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (pulling-apart-operational-data): Confirma o Cap. 6 de SAHP: particionar estado operacional em registros granulares no banco cria desafios de coordenação entre registros e amplificação de leitura que exigem índices explícitos de roteamento.
- **[confirms] philosophy-design** (designing-for-performance): Ilustra a otimização de estruturas de dados no caminho crítico de Ousterhout: search labels binários reduzem um fan-out de 100 blocos para 1 bloco, e a codificação compacta no Postgres reduz o armazenamento do índice em 5×.

---

## 4. Escala em Produção com Milhões de Ops/Min, Modo Offline e Colaboração com Agentes de IA

- **Seção original:** Takeaways
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/notion-concurrent-editing-crdts#production-scale-offline-and-agent-collab

> **Em linguagem simples:** Lançado em julho de 2025, o motor CRDT do Notion processa milhões de operações por minuto (~2,0M–3,88M exibidos na telemetria de produção), provando que CRDTs funcionam em escala massiva sobre blocos relacionais — e transformando texto colaborativo em base de plataforma para Modo Offline, colaboração com agentes de IA, presença em tempo real e sugestões em lote.

### Teoria Completa e Raciocínio

Transformar algoritmos acadêmicos de CRDT (RGA e Peritext) na espinha dorsal de produção do Notion exigiu unir teoria de pesquisa com escala massiva e um modelo flexível baseado em blocos. O Notion colocou o novo sistema de CRDT em produção em **julho de 2025**, tornando-o uma das maiores implantações de CRDT do mundo.

Em produção, o sistema processa **milhões de operações CRDT por minuto**. O gráfico de telemetria de produção inspecionado no artigo (`CRDT transaction counts`, cobrindo aproximadamente de 13:15 a 19:00 em um eixo Y de 1,40M a 4,20M) mostra carga contínua de alto volume oscilando entre cerca de **2,0M e 3,88M transações** por intervalo (com pico próximo a 3,88M por volta das 18:35 e breves quedas pontuais até ~1,6M–1,9M). Sustentar essa vazão sobre registros de bloco explica por que otimizações como compressão por run-length, armazenamento de anotações apenas no primeiro item, search labels com consulta por prefixo e codificação compacta 5× no Postgres eram essenciais e não micro-otimizações opcionais.

Além de eliminar sobrescritas no mesmo bloco para times de centenas ou milhares de editores humanos, o modelo de dados CRDT virou um multiplicador estratégico para o roadmap do Notion. Primeiro, ele sustenta diretamente o **Modo Offline**, garantindo que edições desconectadas se fundam sem perda ao reconectar. Segundo, viabiliza **colaboração com agentes (agent collaboration)** — permitindo que agentes de IA e humanos editem os mesmos blocos ao vivo concorrentemente sem colisões LWW. Terceiro, os autores destacam essa base para futuros recursos, incluindo melhoria na **presença em tempo real de colaboradores** e **sugestões em lote (batched suggestions)** que podem ser publicadas e aceitas em conjunto.

### Princípio e Regra

- **Trate Estado Livre de Conflitos como Substrato de Plataforma para Offline e Agentes IA:** Invista em modelagem de dados com CRDT não apenas para corrigir raras colisões de digitação humana, mas como o substrato unificado de concorrência exigido por Modo Offline, edição concorrente de agentes de IA, presença precisa e sugestões revisáveis em lote. *(Agentes de IA editam de forma assíncrona e rápida sobre workspaces vivos exatamente como clientes offline; um substrato CRDT permite que humanos, dispositivos offline e agentes componham alterações com segurança pelo mesmo protocolo determinístico.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O Notion implantou este sistema CRDT em produção em julho de 2025, tornando-o uma das maiores implantações de CRDT do mundo.
- O sistema em produção processa milhões de operações CRDT a cada minuto.
- O gráfico de telemetria inspecionado (`CRDT transaction counts`) cobre aproximadamente 13:15–19:00 em eixo Y de 1,40M–4,20M, exibindo ~2,0M–3,88M transações por intervalo (pico de ~3,88M por volta das 18:35 com quedas pontuais até ~1,6M–1,9M).
- O modelo de dados CRDT sustenta o Modo Offline e a colaboração com agentes, além de servir de base para melhorar a presença em tempo real de colaboradores e sugestões em lote que podem ser publicadas e aceitas juntas.

**O que inferimos para engenharia:**
- Agentes de IA atuam como colaboradores assíncronos de alta frequência: sem um substrato CRDT, um agente gerando edições em uma janela de latência de 10 segundos de LLM constantemente sobrescreveria — ou seria sobrescrito por — um humano digitando no mesmo bloco sob LWW.
- IDs estáveis de text items e anotações no estilo Peritext viabilizam naturalmente tanto presença de cursor (ancorando o cursor remoto a um ID imutável em vez de um offset numérico instável) quanto sugestões em lote atômicas (agrupando operações relacionadas de inserção/exclusão/anotação sob um único ID revisável).

*O fluxo de edição concorrente humano+agente abaixo é um blueprint arquitetural original mostrando como IDs de sessão CRDT, relógios de Lamport e grupos de sugestões em lote unificam edições humanas, offline e de agentes de IA.*

### Exemplo Prático (Exemplo Criado para Ensino): Colaboração Unificada de Humanos, Clientes Offline e Agentes de IA sobre um Único Protocolo CRDT

- **Cenário:** Um usuário digita ao vivo no Bloco A enquanto um agente de escrita de IA leva 8 segundos para propor uma reescrita em vários trechos e um dispositivo móvel reconecta após 2 horas offline — todos mirando o mesmo documento.
- **Implementação:** Atribua ao agente de IA seu próprio session ID CRDT (ex.: `Agent42`), emita suas edições propostas como um lote de sugestões etiquetado referenciando exatamente a text instance, search label e origens lidas 8 segundos antes, e deixe o servidor fundir os três fluxos deterministicamente sem bloquear o humano.

```text
LIVE WORKSPACE CONCURRENCY OVER SHARED CRDT SUBSTRATE
-----------------------------------------------------
[Human Browser  | session=H1]  Live typing + Enter split (A -> L, R)  ─┐
[Offline Mobile | session=M9]  2h queued ops on instance A, label ''   ├─> Server CRDT Merge
[AI Agent       | session=AG7] 8s-delayed batch (suggestion_group=sg1) ┘     (Prefix Lookup + RGA + Peritext)
                                                                                  │
                                                                                  v
  1. Human's live keystrokes & Enter split never freeze waiting on AI agent or offline lock.
  2. Mobile's stale ops route via prefix match '' -> {L, R} and resolve cleanly via tombstones.
  3. Agent's batched suggestion ops attach to exact origins and can be accepted/rejected atomically.
```

- **Resultado:** Elimina a UX de 'agente de IA travou seu parágrafo' e sobrescritas silenciosas por LWW, permitindo que humanos, dispositivos offline e agentes LLM editem exatamente os mesmos blocos em paralelo com segurança.

### Como Aplicar Passo a Passo

1. Modele agentes de IA de escrita/código como sessões CRDT de primeira classe com session IDs próprios em vez de sobrescritores privilegiados de bloco inteiro no servidor.
2. Monitore em telemetria de produção a vazão de transações CRDT, a média de blocos lidos por operação (seletividade dos search labels) e a razão de tombstones para texto vivo.
3. Ancore cursores de presença em tempo real e lotes revisáveis de sugestões em IDs imutáveis de itens CRDT em vez de índices numéricos frágeis.
4. Faça testes de estresse com tempestades de reconexão offline e rajadas concorrentes de edição humano+agente antes de liberar escrita offline ou por agentes autônomos.

- **Onde usar:** Plataformas SaaS colaborativas adicionando Modo Offline, agentes de IA coeditores ao vivo ou sugestões revisáveis em lote sobre documentos compartilhados.
- **Quando evitar:** MVPs iniciais com fluxos de usuário único e sem exigência de modo offline ou agentes concorrentes, onde infraestrutura completa de CRDT adiciona complexidade prematura de schema e migração antes do product-market fit.
- **Verificação:** Verifique em teste de carga que digitação humana ao vivo + escritas de agente de IA com 10 segundos de atraso + replay offline geram zero edições perdidas e mantêm a mediana de buscas de bloco no banco próxima de 1.

### Trade-Offs

- **Dar operações nativas CRDT aos agentes de IA vs. travar blocos enquanto um agente gera texto?** Travar blocos durante a geração do LLM é trivial de implementar, mas degrada a experiência em janelas de latência de 5 a 30 segundos; sessões CRDT nativas permitem que humanos continuem editando livremente enquanto agentes enviam propostas em fluxo ou em lote sobre origens estáveis.
- **Migração completa para CRDT em plataforma baseada em blocos vs. adoção incremental?** Adaptar CRDTs sobre um banco relacional de blocos já operando em milhões de ops/min exige migração cuidadosa e engenharia de armazenamento compacto, mas destrava Modo Offline, colaboração com agentes, presença e sugestões em lote em um único modelo unificado.

### Erros Comuns e Anti-Padrões

- Permitir que agentes de IA gravem snapshots completos de blocos via endpoints REST com LWW enquanto humanos digitam ativamente no mesmo documento.
- Lançar Modo Offline sobre um backend LWW assumindo que usuários raramente editarão os mesmos blocos enquanto estiverem desconectados.

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (architecture-characteristics-defined): Confirma o Cap. 4 de FSA2: características arquiteturais como resiliência offline, integridade em alta concorrência e evolutibilidade futura (colaboração com agentes, sugestões em lote) exigem decisões estruturais no modelo de dados, não remendos de UI.
- **[updates] ai-engineering** (ai-architecture-user-feedback): Atualiza o Cap. 10 de AIE sobre arquitetura de produtos colaborativos humano-IA: CRDTs resolvem o descompasso de concorrência entre edições assíncronas lentas de LLMs e edição humana em tempo real em documentos compartilhados.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected Character Tree + Peritext Anchors) — Links de Origem da Árvore RGA e Âncoras Peritext Extensíveis vs. Não Extensíveis

- **O que mostra:** A árvore RGA convergida da Versão 3 (`start` -> `A@1..A@6` ['Build '] -> `E@13..E@17` ['cool '] -> `A@7..A@12` ['things'] -> `C@13..C@20` [' quickly'] -> `end`) com setas de origem (tanto `E@13` quanto `A@7` apontam de volta para `A@6`) e as âncoras Peritext exatas distinguindo **negrito** extensível (`before C@13`) de **hiperlink** não extensível (`after A@12`).
- **Como ler:** Leia da esquerda para a direita para ver a ordem do texto renderizado e siga as setas superiores para trás para ver a origem imutável de cada nó. Compare os dois colchetes inferiores na borda direita de `'s'` (`A@12`): um novo caractere inserido após `A@12` cai dentro de `[before E@13 .. before C@13]` (herda negrito), mas fora de `[before E@13 .. after A@12]` (não estende o hiperlink).
- **Insight central:** Deslocar uma única âncora de `before C@13` para `after A@12` separa com precisão formatação extensível (negrito) de anotações não extensíveis (hiperlinks) sob inserções concorrentes arbitrárias.

```text
Origin pointers (both E@13 'c' and A@7 't' reference origin A@6 ' '):
            +-----------------------(origin A@6)---------------------+
            |                                                        v
[start]<-[A@1..A@6]<-[E@13..E@17]   [A@7..A@12]<-[C@13..C@20]  [end]
  ' '     'Build '     'cool '       'things'     ' quickly'    ' '
                       ^                   ^      ^
                       |                   |      |
                       |  after A@6        |      | before C@13
                before E@13          after A@12   |
                       |                   |      |
   BOLD (extendable)   +-------------------|------+  <- Insert after A@12 lands INSIDE bold
   LINK (non-extend.)  +-------------------+         <- Insert after A@12 lands OUTSIDE link

Same-origin conflict rule (e.g., E@18 vs C@13 after A@12): highest Lamport clock first (18 > 13), session ID tie-breaker.
```

### Figure 2 (Cross-Block Split & Search-Label Routing Architecture) — Divisão Concorrente Entre Blocos com Text Instances e Search Labels por Prefixo

- **O que mostra:** Como dividir o Bloco A (`"Build things"`) duas vezes gera slices rotuladas `L` (`"Build"`), `RL` (`"thing"`) e `RR` (`"s"`) em três registros separados do banco mantendo a mesma `text_instance = A`, e como a busca por prefixo (`starts with 'R'`) roteia a edição concorrente de Charlie sem varrer slices irrelevantes.
- **Como ler:** Acompanhe de cima para baixo conforme as divisões particionam a árvore de slices (`""` -> `L`/`R` -> `RL`/`RR`), depois siga a operação concorrente de Charlie à direita através da tabela de mapeamento `text_instance <-> block` usando consulta por prefixo (`R*`) em vez de igualdade exata.
- **Insight central:** Text instances estáveis preservam a alcançabilidade das origens entre registros do banco, enquanto search labels binários compactos com busca por prefixo eliminam o gargalo de amplificação de leitura de 99 divisões / 100 blocos.

```text
               Text Instance A  (initial slice label: "")
                     [ "Build things" ]  (Block A)
                             |
                    Split #1 (Emma presses Enter)
                 +-----------+-----------+
                 v                       v
        label: "L"                  label: "R"
     [ "Build" ] (Block A)      [ "things" ] (Block B)
                                         |
                                Split #2 (concurrent!)
                                   +-----+-----+
                                   v           v
                             label: "RL"   label: "RR"
                         [ "thing" ] (B)  [ "s" ] (Block C)

  MAPPING TABLE (compact 5x Postgres encoding)        CHARLIE'S CONCURRENT OP
  +----------+-------+----------+                     instance: A | label: "R"
  | Instance | Label | Block ID |                     origin: A@12 ('s') + " quickly"
  +----------+-------+----------+                            |
  | A        | L     | Block A  | <-- pruned!                v
  | A        | RL    | Block B  | <-- prefix "R*" matches -> scan B & C only
  | A        | RR    | Block C  | <-- origin A@12 found!  -> Block C = "s quickly"
  +----------+-------+----------+
```

## Comparação de Arquiteturas de Editores em Blocos Concorrentes (LWW vs. CRDT Delete+Insert vs. CRDT Text-Slice do Notion)

| Capacidade / Dimensão | LWW por Bloco (Notion Pré-2025) | CRDT por Bloco (Divisão Delete + Insert) | CRDT do Notion (RGA + Peritext + Slices com Search Labels) |
| --- | --- | --- | --- |
| Edições concorrentes no mesmo bloco | Perda silenciosa de dados (última chegada sobrescreve anterior) | Fusão determinística via CRDT de sequência | Fusão RGA determinística (relógio Lamport desc, desempate por session ID) |
| Modo Offline e edições de agentes de IA | Alto risco de apagar edições offline/agentes na sincronização | Seguro em blocos intactos; frágil em divisões | Suporte nativo via tombstones, origens estáveis e linhagem entre blocos |
| Bordas de formatação rich text | Sobrescritas no bloco inteiro apagam estilos concorrentes | Varia; exige semântica Peritext/âncora para extensibilidade | Âncoras Peritext (`before` próximo = negrito extensível; `after` último = link não extensível), gravadas só no primeiro item |
| Enter concorrente (split) + inserção | Sobrescreve divisão ou perde texto inserido | Divisão como delete-em-A + insert-em-B pode prender edição concorrente no Bloco A (padrão ProseMirror+Yjs) | Text slices + text instance imutável roteiam a edição corretamente para o Bloco B |
| Fan-out de leitura no banco após 99 divisões | 1 leitura de bloco (mas corrompe/perde edições concorrentes) | 1 leitura de bloco (isolado por bloco, sem roteamento entre blocos) | 1 leitura em regime estacionário (ou pequena subárvore `prefix*` em split concorrente) via search labels compactos 5× no Postgres |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] arch-hard-parts#data-ownership-distributed-transactions** (2026-09-18): Demonstra a milhões de ops/min (lançado em julho de 2025) como CRDTs RGA + Peritext + text instances entre blocos substituem locks distribuídos pesados e Last-Write-Wins com perda de dados em mutações colaborativas concorrentes, offline-first e com agentes de IA.
- **[CONFIRMS] arch-hard-parts#pulling-apart-operational-data** (2026-09-18): Confirma o alerta do Cap. 6 de SAHP de que o particionamento fino de registros introduz complexidade operacional entre registros: guardar cada bloco como linha própria no banco obrigou o Notion a criar text slices, text instances estáveis e search labels com consulta por prefixo para evitar fan-out de 100 blocos após 99 divisões.
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-09-18): Confirma a disciplina de performance no caminho crítico de Ousterhout: o Notion manteve o CRDT rápido a milhões de ops/min atacando gargalos de estrutura de dados e índice diretamente — agrupamento de caracteres por run-length, armazenamento de anotações só no primeiro item, search labels binários por prefixo e codificação 5× mais compacta no Postgres.
- **[UPDATES] pragmatic-programmer#concurrency** (2026-09-18): Atualiza recomendações clássicas de concorrência sobre estado compartilhado com replicação otimista moderna: combinar IDs únicos de sessão, relógios de Lamport, tombstones e caminhos de divisão com busca por prefixo entrega convergência determinística sem locks entre humanos, dispositivos offline e agentes de IA concorrentes.
