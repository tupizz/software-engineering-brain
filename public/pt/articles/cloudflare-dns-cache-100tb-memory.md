# ART-26 · Como economizamos 100 terabytes de memória otimizando o cache DNS do 1.1.1.1

> Como cinco otimizações sucessivas de layout de dados em Rust no cache DNS Big Pineapple da Cloudflare reduziram em 56% a memória por entrada, liberaram ~100 TB de RAM em >250 bilhões de entradas, elevaram a vazão de inserção em 43% e reduziram a latência de busca em 19%.

- **Autor / Organização:** Sebastiaan Neuteboom · Cloudflare
- **Publicado em:** 2026-08-27
- **Trilha:** Engenharia de Performance
- **Fonte Original:** https://blog.cloudflare.com/dns-cache-memory-optimization-1111/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/cloudflare-dns-cache-100tb-memory
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 15/17 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Na escala da plataforma Big Pineapple da Cloudflare — que mantém mais de 250 bilhões de entradas de cache DNS simultaneamente no 1.1.1.1, Gateway DNS, DNS Firewall e AS112 — um único byte desperdiçado por entrada custa mais de 250 GB de RAM na frota. Estruturas idiomáticas de Rust (`Vec<T>`, `String`, listas separadas por seção, nomes de owner sempre alocados e enums `RecordData` inflados pela variante `NAPTR` de 136 bytes) inchavam silenciosamente cada entrada para 953 bytes líquidos (1,1 KB alocado) e fragmentavam alocações no heap.
- **Público-alvo:** Engenheiros de sistemas e Rust, engenheiros de performance otimizando caches em memória de altíssima cardinalidade, times de infraestrutura operando serviços DNS/rede em grande escala e arquitetos decidindo entre grafos de objetos parseados e layouts binários compactos.
- **Argumento central:** Na escala de centenas de bilhões de entradas imutáveis em memória, otimização de memória não é um trade-off de velocidade por espaço — é uma disciplina de layout de dados e eliminação de alocações que melhora memória, vazão de inserção e latência de busca ao mesmo tempo. Ao congelar coleções expansíveis (`Box<[T]>`/`Box<str>`), achatar cabeçalhos de múltiplas listas em offsets compactos e bitflags, omitir campos redundantes com a chave (`Option<Box<Name>>`), remover o padding de pior caso em enums e convergir para um layout híbrido de metadados estruturados com buffer contíguo em wire format (`Box<[u8]>`) montado via scratchspace reutilizável, a Cloudflare reduziu em 56% o consumo por entrada enquanto elevou a vazão de inserção em 43% e reduziu a latência de busca em 19%.
- **Progressão:** O artigo estabelece a economia de bytes em escala de frota (>250 bilhões de entradas, multiplicação por ECS) e um harness de benchmark com alocador customizado antes de percorrer cinco otimizações cumulativas de layout em Rust: (1) `Vec`/`String` → `Box<[T]>`/`Box<str>`, (2) lista única achatada + offsets `u16` + empacotamento de alinhamento com bitflags, (3) elisão do owner via `Option<Box<Name>>` inferido da `CacheKey`, (4) boxing das variantes grandes do enum `RecordData` com diagnóstico de arredondamento de size-classes no jemalloc e espalhamento no heap, e (5) layout híbrido de metadados estruturados + buffer contíguo `Box<[u8]>` em wire format com cópia direta na leitura e scratchspace reutilizável na inserção — encerrando com os platôs de memória residente em produção de maio a julho de 2026 (~100 TB liberados).

### Como Explicar para Humanos

Imagine armazenar 250 bilhões de encomendas onde cada envelope minúsculo é guardado dentro de uma pasta sanfonada com divisórias sobrando (para o caso de crescer, embora nunca vá mudar), separado em três subpastas, carimbado com o endereço duas vezes e colocado dentro de uma caixa do tamanho de um piano de cauda só porque existe um piano raro no catálogo. A Cloudflare congelou as pastas, unificou as divisórias, parou de repetir o endereço e compactou os dados variáveis em uma tira contígua — cortando o espaço pela metade e deixando empacotamento e busca bem mais rápidos.

### Como Operacionalizar em LLMs

Aplique esta auditoria em cinco etapas sempre que otimizar caches imutáveis de alta cardinalidade em memória em Rust ou linguagens de sistemas: (1) envolva o alocador do sistema em um benchmark com mix realista medindo número de alocações, bytes alocados, vazão de inserção e latência de busca juntos; (2) troque `Vec<T>`/`String` imutáveis após escrita por `Box<[T]>`/`Box<str>`; (3) consolide múltiplas listas de seções em uma única fatia contígua com offsets `u16` e booleanos em bitflag para eliminar padding de alinhamento; (4) omita campos que quase sempre duplicam a chave de busca usando `Option<Box<T>>`; (5) audite a assimetria de tamanho em enums frente à distribuição real de tráfego e, quando o boxing das variantes raras ainda sofrer arredondamento de bins do jemalloc e cache misses por dispersão no heap, migre para metadados estruturados pareados com um único buffer contíguo `Box<[u8]>` em wire format com prefixo de tamanho, montado via scratchspace reutilizável.

## Princípios Centrais

- **Em Escala de Bilhões de Entradas, Cada Byte de Struct É Infraestrutura:** Quando uma frota mantém centenas de bilhões de entradas em cache, economizar poucos bytes por struct se multiplica diretamente em dezenas de terabytes e dezenas de servidores físicos.
- **Nunca Pague Custo de Crescimento por Dados Imutáveis Após a Escrita:** Contêineres expansíveis como `Vec<T>` e `String` pertencem à fase de construção; uma vez armazenados de forma imutável no cache, converta-os em fatias fixas (`Box<[T]>`, `Box<str>`) para eliminar campos de capacidade e slots ociosos no heap.
- **Impeça que Variantes Raras Taxem o Caminho Comum:** Enums como tipos soma dimensionam todas as instâncias pela maior variante; sempre cruze o tamanho em bytes do enum com a frequência real do tráfego para que uma variante rara de 136 bytes não adicione padding silencioso em >80% do tráfego.
- **Buffers Contíguos Compactados Superam Tanto o Inchaço de Enums Quanto o Boxing no Heap:** Substituir objetos individuais encaixotados no heap por um único buffer contíguo de bytes com prefixo de tamanho elimina o arredondamento de classes do alocador, reduz a contagem de alocações para uma e restaura a localidade de cache da CPU.
- **Meça Alocações, Vazão, Latência e RSS em Regime Permanente Juntos:** Otimizações de memória precisam ser validadas tanto por um microbenchmark com alocador customizado (medindo bytes, contagem de alocações, vazão e latência) quanto pelos platôs de memória residente em regime permanente na produção.

---

## 1. Economia de Bytes em Escala de Frota, Amplificação por ECS e Benchmarking com Alocador Customizado

- **Seção original:** Introduction, What we cache & Benchmarking memory usage
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/cloudflare-dns-cache-100tb-memory#scale-economics-and-measurement-harness

> **Em linguagem simples:** Quando o cache DNS Big Pineapple da Cloudflare guarda mais de 250 bilhões de entradas, cada único byte desperdiçado custa mais de 250 GB na frota — especialmente onde o EDNS Client Subnet multiplica variantes em cache. Antes de alterar qualquer estrutura, o time construiu um benchmark ponderado pelo tráfego real com um wrapper de alocador customizado em Rust para validar cada economia de memória junto com vazão de inserção e latência de busca.

### Teoria Completa e Raciocínio

O Big Pineapple é a plataforma compartilhada em Rust que sustenta o resolvedor público 1.1.1.1, o Gateway DNS, o DNS Firewall, o AS112 e outros serviços DNS da Cloudflare. A qualquer instante, a frota mantém mais de 250 bilhões de entradas de cache DNS em memória. Essa cardinalidade transforma o layout microscópico de structs em orçamento direto de hardware: um único byte desperdiçado por entrada custa mais de 250 gigabytes de RAM na frota. No cold start, cada instância sobe com o cache vazio e vai preenchendo até atingir o limite máximo de entradas, quando passa a expulsar itens mais antigos ou menos populares. O tamanho exato do cache varia por data center, e regiões com alto uso de EDNS Client Subnet (ECS) sofrem pressão redobrada: como servidores autoritativos devolvem respostas diferentes conforme a sub-rede do cliente, o Big Pineapple precisa armazenar múltiplas versões da mesma consulta, elevando tanto a contagem de entradas quanto a memória consumida por cada uma.

Cada item em cache é um par chave-valor modelado por duas structs em Rust. `CacheKey` identifica a consulta com `qname: Name`, `qtype: Rtype`, `authenticated: bool` e `tag: Vec<u8>`. `CacheEntry` guarda a resposta DNS e metadados de controle: `timestamp: UnixTimeStamp`, `inception: Instant`, `ttl: Ttl`, `hits: u32`, `answers: Vec<Record>`, `authority: Vec<Record>`, `additional: Vec<Record>` e `errors: Vec<ExtendedError>` (além de outros campos). Por terem sido escritas com tipos ergonômicos e genéricos de Rust, várias dessas estruturas carregavam overhead de execução que se tornava peso morto assim que a entrada era gravada no cache.

Para avaliar otimizações com rigor sem degradar velocidade, a Cloudflare criou um benchmark sintético que preenche o cache com entradas geradas aleatoriamente aproximando o tráfego de produção: 56% registros `A`, 25% `AAAA` e 19% `TXT`, com 1 a 4 registros por entrada. Nesse harness, registros `TXT` representam todos os tipos de tamanho variável fora de `A`/`AAAA`, com tamanhos sorteados entre 64 e 224 bytes — próximos do tamanho médio visto em produção para tipos variáveis. Em vez de estimar memória apenas com `std::mem::size_of`, o benchmark envolve o alocador `System` do Rust em um alocador customizado que registra tanto a quantidade quanto o tamanho exato das alocações por entrada, medindo simultaneamente vazão de inserção e latência de busca no fluxo completo do cache.

De forma crucial, o autor ressalta por que microbenchmarks isolados nunca bastam. Entradas sintéticas aproximam a produção sem reproduzi-la exatamente, e a memória residente real do processo (RSS) depende ainda do mix de tráfego, da taxa de ocupação do cache, do estado interno do alocador e da memória usada fora do cache. Por isso, cada mudança foi validada em duas camadas: primeiro no benchmark com alocador customizado (espaço e velocidade juntos) e depois na memória residente em regime permanente das instâncias em produção durante o rollout.

### Princípio e Regra

- **Instrumente Alocações de Heap e Velocidade Antes de Otimizar o Layout:** Antes de alterar structs de cache de alta cardinalidade, construa um benchmark ponderado pela produção com um alocador contador que meça quantidade de alocações, bytes alocados, vazão de inserção e latência de busca em conjunto. *(`size_of::<T>()` esconde alocações indiretas no heap, capacidades sobrando e arredondamentos de bins do alocador, enquanto benchmarks focados só em memória deixam passar regressões de CPU no caminho crítico.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O Big Pineapple sustenta 1.1.1.1, Gateway DNS, DNS Firewall, AS112 e outros serviços DNS da Cloudflare, armazenando mais de 250 bilhões de entradas de cache DNS; desperdiçar 1 byte por entrada custa >250 GB na frota.
- No cold start, o cache preenche até o limite máximo de entradas antes de expulsar itens mais antigos ou menos populares; o tamanho varia por data center; EDNS Client Subnet (ECS) exige guardar múltiplas versões da mesma consulta, aumentando contagem de entradas e memória por entrada.
- Campos originais de `CacheKey`: `qname: Name`, `qtype: Rtype`, `authenticated: bool`, `tag: Vec<u8>`. Campos originais de `CacheEntry`: `timestamp: UnixTimeStamp`, `inception: Instant`, `ttl: Ttl`, `hits: u32`, `answers: Vec<Record>`, `authority: Vec<Record>`, `additional: Vec<Record>`, `errors: Vec<ExtendedError>`.
- Distribuição do benchmark: 56% `A`, 25% `AAAA`, 19% `TXT` (64–224 bytes aleatórios representando todos os tipos variáveis fora de `A`/`AAAA`), 1 a 4 registros por entrada; usa um alocador customizado envolvendo o alocador `System` do Rust para medir quantidade e tamanho de alocações por entrada junto com vazão de inserção e latência de busca; validado com memória residente em produção durante o rollout.

**O que inferimos para engenharia:**
- Há uma distinção sutil entre o alocador do benchmark (`System`) e o de produção (`jemalloc`, citado na Seção 4): um wrapper sobre `System` mede com precisão os bytes solicitados e a contagem de alocações, enquanto o RSS em produção reflete também arredondamento de size-classes e arenas do jemalloc — explicando diferenças entre footprint líquido (953 B), alocações (1,1 KB) e deltas de RSS em produção.
- Qualquer cache multi-tenant ou personalizado (ex.: por GeoIP, coorte de experimento A/B ou escopo de autenticação) sofre exatamente a mesma amplificação de cardinalidade que o ECS e se beneficia desproporcionalmente da compactação por entrada.

*O wrapper `GlobalAlloc` contador em Rust abaixo é uma criação original ilustrando como medir número de alocações e bytes por entrada junto com vazão e latência em um harness de benchmark em Rust.*

### Exemplo Prático (Exemplo Criado para Ensino): Wrapper Contador de `GlobalAlloc` para Benchmarking de Cache por Entrada

- **Cenário:** Você mantém um serviço em Rust que armazena 50 milhões de respostas HTTP/API parseadas em RAM e precisa de uma linha de base repetível de bytes no heap, contagem de alocações, inserções/s e nanossegundos de busca antes de refatorar structs.
- **Implementação:** Envolva `std::alloc::System` em um `#[global_allocator]` com contadores atômicos, tire snapshots antes e depois de inserir um lote sintético ponderado pela produção e divida pelo número de entradas.

```text
use std::alloc::{GlobalAlloc, Layout, System};
use std::sync::atomic::{AtomicUsize, Ordering::Relaxed};

struct CountingAlloc;
static LIVE_BYTES: AtomicUsize = AtomicUsize::new(0);
static ALLOC_COUNT: AtomicUsize = AtomicUsize::new(0);

unsafe impl GlobalAlloc for CountingAlloc {
    unsafe fn alloc(&self, layout: Layout) -> *mut u8 {
        let ptr = unsafe { System.alloc(layout) };
        if !ptr.is_null() {
            LIVE_BYTES.fetch_add(layout.size(), Relaxed);
            ALLOC_COUNT.fetch_add(1, Relaxed);
        }
        ptr
    }
    unsafe fn dealloc(&self, ptr: *mut u8, layout: Layout) {
        LIVE_BYTES.fetch_sub(layout.size(), Relaxed);
        unsafe { System.dealloc(ptr, layout) };
    }
}

#[global_allocator]
static GLOBAL: CountingAlloc = CountingAlloc;
// Report: bytes_per_entry = delta_live_bytes / N, allocs_per_entry = delta_allocs / N
```

- **Resultado:** Expõe alocações ocultas no heap por entrada (como buffers internos de `Vec`/`String`) que `std::mem::size_of` não enxerga, fornecendo um placar exato de antes e depois para cada mudança de layout.

### Como Aplicar Passo a Passo

1. Calcule o multiplicador de bytes da sua frota (`entradas_ativas_na_frota × 1 byte`) para ancorar o esforço de engenharia em economia real de RAM e servidores.
2. Amostre o tráfego real de produção para definir percentuais de tipos e distribuições de tamanho (ex.: 56% `A`, 25% `AAAA`, 19% `TXT` de 64–224 B e 1–4 registros/entrada na Cloudflare).
3. Instrumente um binário de benchmark com wrapper customizado de `GlobalAlloc` medindo bytes líquidos, bytes alocados totais e número de alocações por entrada.
4. Execute benchmarks de vazão de inserção e latência de busca na mesma suíte para que nenhuma economia de espaço cause regressão silenciosa de velocidade no caminho quente.

- **Onde usar:** Caches em memória de alta cardinalidade, tabelas de roteamento, stores de sessão, feature stores e índices com milhões a bilhões de entradas na frota.
- **Quando evitar:** Caches de baixa cardinalidade (<100 mil entradas) onde a RAM total é de poucos megabytes e micro-otimizações de layout adicionam complexidade sem ganho mensurável de infraestrutura.
- **Verificação:** Confirme que o benchmark imprime bytes líquidos/entrada, bytes alocados/entrada, contagem de alocações/entrada, inserções/s e latência de busca em ns em um único comando repetível antes da primeira edição de struct.

### Trade-Offs

- **Benchmark sintético ponderado pela produção vs. replay completo de tráfego de produção?** Distribuições sintéticas (56% A / 25% AAAA / 19% TXT) iteram em segundos e isolam a mecânica do layout com clareza, mas não capturam fragmentação real do alocador nem RSS fora do cache — exigindo validação complementar nos platôs de produção.
- **Envolver o alocador `System` vs. rodar o benchmark diretamente sobre o `jemalloc` de produção?** Envolver `System` oferece contagens determinísticas e tamanhos exatos independentes de alocador entre mudanças, enquanto `jemalloc` adiciona arredondamento real de size-classes e comportamento de thread-cache que depois aparecem no RSS de produção.

### Erros Comuns e Anti-Padrões

- Confiar apenas em `std::mem::size_of::<CacheEntry>()` ignorando filhos alocados no heap (`Vec`, `String`, `Box`) que dominam a RAM real por entrada.
- Fazer benchmark com payloads sintéticos uniformes ou de um único tipo (ex.: 100% registros `A`), ocultando distorções de tipos variáveis como `TXT` e variantes raras como `NAPTR`.

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirma a regra de FSA2 de que características arquiteturais como consumo de memória e latência precisam ser objetivamente instrumentadas com benchmarks antes e durante as mudanças.
- **[confirms] philosophy-design** (designing-for-performance): Alinha-se à disciplina de Ousterhout no Cap. 20 de APOSD: meça antes de otimizar para direcionar o esforço de design ao custo dominante real no caminho crítico.

---

## 2. Congelando Coleções Expansíveis (`Box<[T]>`) e Achatando Múltiplas Listas com Empacotamento de Alinhamento

- **Seção original:** The cost of capacity & Fewer lists, fewer pointers
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/cloudflare-dns-cache-100tb-memory#immutable-collections-and-struct-packing

> **Em linguagem simples:** Respostas DNS em cache nunca crescem após a inserção, então todo `Vec<T>` e `String` desperdiça um campo de capacidade de 8 bytes e slots livres no heap. Converter 8 campos expansíveis para `Box<[T]>`/`Box<str>` economizou mais de 15 TB na frota, e unificar três listas separadas de seções DNS em uma única lista com dois offsets `u16` de 2 bytes — além de compactar booleanos em um bitflag — cortou mais 28+ bytes por entrada incluindo padding oculto de alinhamento em Rust.

### Teoria Completa e Raciocínio

Em Rust em arquiteturas 64 bits, `Vec<T>` é uma tripla de 24 bytes: ponteiro de 8 bytes para o heap, comprimento de 8 bytes e capacidade de 8 bytes. Ao fazer push, o `Vec` verifica se o comprimento ultrapassa a capacidade e cresce tipicamente de forma exponencial — deixando slots não usados no heap (por exemplo, um `Vec` com capacidade 8 e 5 itens armazenados desperdiça 3 slots inteiros no heap). `String` envolve `Vec<u8>` e paga exatamente a mesma taxa. Embora indispensável durante o parsing e montagem da resposta, respostas DNS no Big Pineapple são estritamente imutáveis após irem para o cache: nunca recebem novos elementos. Trocar `Vec<T>` por `Box<[T]>` (16 bytes: ponteiro + comprimento, alocação exata) e `String` por `Box<str>` elimina tanto a palavra de capacidade de 8 bytes quanto toda a folga reservada no heap. Como cada entrada do cache tinha 8 campos `Vec` e `String`, apenas essa troca economizou 64 bytes por entrada no cabeçalho da struct (8 × 8 bytes) além da sobra no heap — somando mais de 15 terabytes liberados em >250 bilhões de entradas.

A segunda ineficiência estrutural vinha de armazenar as três seções da resposta DNS — `answers`, `authority` e `additional` — em três campos `Box<[Record]>` separados. Mesmo sem o campo de capacidade, cada `Box<[Record]>` ainda consome 16 bytes (ponteiro de 8 bytes + comprimento de 8 bytes) e uma alocação separada no heap quando não vazia. Como o número de registros por seção no DNS cabe confortavelmente em um `u16` (2 bytes, até 65.535 registros), a Cloudflare unificou as três seções em uma única lista contígua e trocou os dois cabeçalhos extras de `Box<[Record]>` (2 × 16 = 32 bytes) por dois offsets `u16` marcando o início de cada seção (2 × 2 = 4 bytes), economizando 28 bytes diretos por entrada e reduzindo o número de alocações no heap.

A Cloudflare destaca uma nuance essencial de compilador: economias ao remover ou encolher campos raramente correspondem 1 para 1 ao tamanho final da struct porque o Rust insere padding para satisfazer requisitos de alinhamento e arredonda o tamanho total da struct para um múltiplo do seu maior alinhamento (geralmente 8 bytes em CPUs 64 bits). Esse arredondamento funciona nos dois sentidos: cortar 2 bytes pode render 0 bytes se o padding preencher o espaço de volta, enquanto cruzar uma fronteira de alinhamento gera economia extra. Como exemplo, a Cloudflare também empacotou vários campos `bool` em um único bitflag; ao eliminar o padding ao redor, a struct encolheu mais do que a soma dos bytes dos booleanos individuais.

### Princípio e Regra

- **Achate Dados Imutáveis Multi-Segmento e Audite Fronteiras de Alinhamento:** Converta campos `Vec<T>`/`String` imutáveis após escrita em `Box<[T]>`/`Box<str>`, unifique fatias irmãs em uma única alocação com offsets inteiros compactos e empacote flags booleanas em bitflags inspecionando `size_of` quanto a padding de alinhamento. *(Remover capacidade ociosa, pares redundantes de ponteiro/comprimento e lacunas de alinhamento elimina tanto o inchaço inline da struct quanto alocações extras no heap sem sacrificar segurança de tipos nem ergonomia de slices.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- `Vec<T>` armazena ponteiro, comprimento e capacidade; respostas DNS nunca são modificadas após entrarem no cache, tornando o campo de capacidade de 8 bytes e slots sobrando no heap (ex.: capacidade 8 com 5 itens deixando 3 slots vazios) puro desperdício.
- Substituir 8 campos `Vec` e `String` por entrada por `Box<[T]>` e `Box<str>` economiza 8 bytes por campo (64 bytes por entrada) além do espaço extra de crescimento no heap, totalizando mais de 15 terabytes em >250 bilhões de entradas.
- Unificar `answers`, `authority` e `additional` em uma única lista com dois offsets `u16` (2 bytes cada) remove dois cabeçalhos `Box<[T]>` (cada um com ponteiro de 8 bytes + comprimento de 8 bytes), economizando 28 bytes por entrada.
- O Rust insere padding de alinhamento e arredonda o tamanho da struct para um múltiplo do alinhamento; empacotar vários booleanos em um único bitflag reduziu o padding ao redor e encolheu a struct mais do que o tamanho somado dos booleanos.

**O que inferimos para engenharia:**
- Chamar `.into_boxed_slice()` em um `Vec<T>` cuja capacidade excede o comprimento dispara uma realocação de encolhimento; em builders de vida curta, pré-dimensionar com `Vec::with_capacity(exato)` ou copiar de um scratch buffer reutilizável evita custo de dupla alocação.
- Adicionar asserções de `#[test]` sobre `std::mem::size_of::<CacheEntry>()` (e usar `RUSTFLAGS="-Zprint-type-sizes"` em nightly) impede que PRs futuros reintroduzam acidentalmente 8 bytes de padding via um `bool` ou `Vec` distraído.

*A struct Rust `CompactSections` e o teste de guarda com `size_of` abaixo são criações originais demonstrando lista única com offsets `u16`, `Box<[T]>` e empacotamento em bitflag.*

### Exemplo Prático (Exemplo Criado para Ensino): Achatando Três Seções `Vec<T>` em Um Único `Box<[T]>` + Offsets `u16` e Bitflags

- **Cenário:** Uma struct de resposta em cache guarda `answers`, `authority` e `additional` em três `Vec<Record>` (72 bytes inline + 3 alocações no heap) além de quatro flags booleanas.
- **Implementação:** Concatene todas as seções em um único `Box<[Record]>`, grave `authority_start: u16` e `additional_start: u16`, empacote os booleanos em um bitflag `u8` e exponha acessores de slice com custo zero.

```text
pub struct CompactSections<R> {
    records: Box<[R]>,       // 16 B (ptr + len), 1 heap allocation
    authority_start: u16,    // 2 B
    additional_start: u16,   // 2 B
    flags: u8,               // 1 B (packs up to 8 booleans)
} // 24 B total (vs. 72+ B for three Vec<R> + bools)

impl<R> CompactSections<R> {
    pub fn answers(&self) -> &[R] {
        &self.records[..self.authority_start as usize]
    }
    pub fn authority(&self) -> &[R] {
        &self.records[self.authority_start as usize..self.additional_start as usize]
    }
    pub fn additional(&self) -> &[R] {
        &self.records[self.additional_start as usize..]
    }
}

#[test]
fn compact_sections_size_budget() {
    assert_eq!(std::mem::size_of::<CompactSections<u64>>(), 24);
}
```

- **Resultado:** Reduz o cabeçalho das seções de 72+ bytes em até 3 alocações no heap para 24 bytes e 1 alocação, preservando APIs limpas de slice `&[R]` para os chamadores.

### Como Aplicar Passo a Passo

1. Audite cada struct de longa duração em cache procurando `Vec<T>`, `String`, `HashMap` ou `VecDeque` nunca mutados após inserção; converta-os para `Box<[T]>` e `Box<str>`.
2. Identifique grupos de listas irmãs com o mesmo tipo de elemento e comprimentos limitados (cabendo em `u16` ou `u32`) e unifique-os em um único `Box<[T]>` com offsets inteiros.
3. Agrupe múltiplos `bool` ou pequenas flags em um bitflag (`u8`/`u16` ou `bitflags!`) e inspecione o tamanho total da struct com `size_of` ou `-Zprint-type-sizes` para detectar padding de alinhamento.
4. Trave os tamanhos finais com testes unitários (`assert_eq!(size_of::<Entry>(), ESPERADO)`) para que futuras features não regridam a memória silenciosamente.

- **Onde usar:** Caches imutáveis orientados a leitura, nós de AST/IR após parsing, tabelas compiladas de roteamento/ACL e snapshots congelados de telemetria.
- **Quando evitar:** Estruturas mutadas in-place com alta frequência (onde reconstruções repetidas de `Box<[T]>` sobrecarregariam o alocador) ou seções cujas contagens podem legitimamente estourar `u16` sem checagem explícita de limite.
- **Verificação:** Verifique se os testes de `size_of` passam, confirme os invariantes `authority_start <= additional_start <= records.len()` em casos extremos (0 registros, limite de `u16`) e confirme queda na contagem de alocações no benchmark.

### Trade-Offs

- **`Box<[T]>` exato vs. `Vec<T>` com `.shrink_to_fit()`?** `shrink_to_fit()` é apenas uma sugestão não garantida e ainda mantém o campo `capacity` de 8 bytes em toda struct; `Box<[T]>` elimina os 8 bytes no nível de tipos e codifica a imutabilidade no compilador.
- **Lista única achatada com offsets `u16` vs. três campos `Box<[Record]>` separados?** O achatamento economiza 28 bytes/entrada e reduz até 3 alocações no heap para 1, ao custo modesto de construir as seções em ordem e validar os limites dos offsets `u16`.

### Erros Comuns e Anti-Padrões

- Deixar tipos mutáveis de construção (`Vec<T>`, `String`) dentro de entradas somente leitura do cache por conveniência, pagando 8 bytes + folga de heap por coleção em bilhões de entradas.
- Adicionar campos `bool` avulsos em structs quentes sem checar `size_of`, disparando sem perceber um salto inteiro de 8 bytes por arredondamento de alinhamento.

### Conexões no Cérebro

- **[confirms] philosophy-design** (modules-should-be-deep): Esconder o armazenamento achatado com offsets `u16` atrás de acessores limpos `answers()`/`authority()`/`additional()` é um módulo profundo clássico: complexidade interna compacta atrás de uma interface simples.
- **[confirms] pragmatic-programmer** (while-you-are-coding): Reforça a orientação de PRAG de entender o custo concreto de recursos das estruturas padrão em vez de tratar contêineres da biblioteca como abstrações gratuitas.

---

## 3. Elisão de Campos Inferidos pelo Contexto: Eliminando Owners Redundantes com `Option<Box<Name>>`

- **Seção original:** Dropping the owner
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/cloudflare-dns-cache-100tb-memory#context-inferred-record-owners

> **Em linguagem simples:** Na maioria das respostas DNS, o nome de owner de cada registro é idêntico ao domínio já guardado na `CacheKey`. Em vez de duplicar um nome de domínio alocado no heap em cada registro — ou pagar custo de CPU no caminho quente seguindo ponteiros de compressão da RFC 1035 — a Cloudflare mudou `owner` para `Option<Box<Name>>`, deixando `None` no caso comum e restaurando o nome a partir da `CacheKey` na hora da leitura.

### Teoria Completa e Raciocínio

Todo registro DNS possui um campo owner indicando a qual domínio ele pertence. Em uma consulta padrão como `dig example.com A`, todos os registros de resposta (`example.com. 300 IN A 198.51.100.1` e `198.51.100.2`) compartilham exatamente o mesmo owner da `qname` consultada. Contudo, o owner nem sempre coincide com a consulta: quando há uma cadeia `CNAME` (`example.com. 300 IN CNAME cdn.example.com.`, seguida de `cdn.example.com. 300 IN A 198.51.100.1` e `.2`), os registros `A` pertencem a `cdn.example.com.` e não a `example.com.`.

O formato de rede (wire format) do DNS resolve nomes repetidos usando compressão de nomes da RFC 1035: após a primeira ocorrência de um domínio, repetições armazenam um ponteiro de 2 bytes para o deslocamento anterior (permitindo que `www.example.com` codifique `www` mais um ponteiro de 2 bytes para `example.com`). Embora excelente na rede, o Big Pineapple optou intencionalmente por NÃO seguir ponteiros de compressão dentro do cache porque perseguir esses ponteiros durante lookups é caro no caminho crítico — um trade-off deliberado de memória por velocidade que inicialmente mantinha o nome completo do owner em cada registro.

A Cloudflare percebeu que podia eliminar a duplicação no caso dominante sem reintroduzir perseguição de ponteiros da RFC 1035. Como a maioria dos registros em cache tem owner igual ao domínio consultado — e a `CacheKey` contendo `qname` já está disponível em todo lookup — a struct `Record` passou a usar `owner: Option<Box<Name>>` junto de `class: Class`, `ttl: Ttl`, `rtype: Rtype` e `data: RecordData`. Quando o owner coincide com o domínio consultado, `owner` fica `None`, evitando completamente uma alocação no heap e permitindo que a montagem da resposta recupere o domínio direto da `CacheKey`. Apenas quando o owner difere (como registros `A` atrás de um `CNAME`) o `Some(Box<Name>)` aloca o nome diferente no heap. O trade-off arquitetural explícito é que `Record` deixa de ser totalmente autocontido — passando a depender da `CacheKey` na leitura — em troca de zerar alocações de owner na grande maioria dos registros em cache.

### Princípio e Regra

- **Omita Campos de Valor Já Garantidos pelo Contexto da Chave de Busca:** Quando um objeto filho de alta cardinalidade repete um campo da chave de busca pai no caso comum, represente-o como `Option<Box<T>>` (`None` = herdar da chave, `Some` = sobrescrita explícita) em vez de duplicar a alocação. *(Em Rust, `Option<Box<T>>` aproveita a otimização de nicho do ponteiro nulo (ocupando os mesmos 8 bytes de um ponteiro simples) enquanto elimina alocações no heap e duplicação de memória sempre que o caso comum prevalece.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Ilustra com `dig example.com A`: respostas normais retornam vários registros `A` cujo owner coincide com `example.com.`, enquanto respostas com `CNAME` trazem `cdn.example.com.` como owner dos registros `A` seguintes.
- A compressão de nomes da RFC 1035 usa ponteiros de 2 bytes para ocorrências anteriores do domínio (ex.: `www` + ponteiro para `example.com`), mas seguir ponteiros de compressão em lookups de cache é caro no caminho crítico.
- Struct `Record` atualizada: `owner: Option<Box<Name>>`, `class: Class`, `ttl: Ttl`, `rtype: Rtype`, `data: RecordData`.
- Quando `owner` é `None`, a montagem da resposta restaura o domínio consultado a partir da `CacheKey` (já presente em todo lookup), evitando alocação no heap; quando difere (ex.: atrás de um `CNAME`), `Some` guarda um ponteiro no heap para o nome completo; `Record` deixa de ser autocontido, mas a maioria dos registros não precisa de alocação no heap para o owner.

**O que inferimos para engenharia:**
- Como `Box<Name>` é não nulo, a otimização de nicho do Rust armazena `Option<Box<Name>>` em exatamente 8 bytes (nulo = `None`, não nulo = `Some`), garantindo zero overhead de tag na struct `Record` enquanto zera alocações no heap para owners idênticos.
- O mesmo padrão de elisão pela chave se generaliza bem para caches multi-tenant (omitindo `tenant_id` nos itens filhos), blocos de séries temporais (omitindo tags já presentes na chave da série) e caches HTTP (omitindo host/path canônico nas variantes).

*O helper `resolve_owner` abaixo é uma criação original ilustrando a normalização na inserção com `Option<Box<Name>>` e a resolução sem alocação na leitura a partir da `CacheKey`.*

### Exemplo Prático (Exemplo Criado para Ensino): Resolução de Owner Sem Alocação com `Option<Box<Name>>` e `CacheKey`

- **Cenário:** Um cache DNS guarda tanto respostas `A` diretas (mesmo owner da consulta) quanto cadeias `CNAME` (owner diferente nos registros `A` de destino) e precisa reconstruir respostas completas no lookup.
- **Implementação:** Na inserção no cache, compare o owner de cada registro com `key.qname`; salve `None` quando igual e `Some(Box::new(owner))` só quando diferir. Na serialização da resposta, empreste `&Name` via `owner.as_deref().unwrap_or(&key.qname)`.

```text
pub struct CachedRecord {
    owner: Option<Box<Name>>, // 8 bytes via niche optimization (None => use key.qname)
    class: Class,
    ttl: Ttl,
    rtype: Rtype,
}

impl CachedRecord {
    pub fn from_parsed(key: &CacheKey, owner: Name, class: Class, ttl: Ttl, rtype: Rtype) -> Self {
        let stored_owner = if owner == key.qname { None } else { Some(Box::new(owner)) };
        Self { owner: stored_owner, class, ttl, rtype }
    }

    #[inline]
    pub fn effective_owner<'a>(&'a self, key: &'a CacheKey) -> &'a Name {
        self.owner.as_deref().unwrap_or(&key.qname)
    }
}
```

- **Resultado:** Elimina alocação no heap para todo registro cujo owner coincide com o domínio consultado com uma única checagem de nulo previsível na leitura, preservando semântica exata para `CNAME` e registros de authority/additional.

### Como Aplicar Passo a Passo

1. Inspecione as structs de valor em cache lado a lado com a chave de busca e liste cada campo que frequentemente duplica dados já armazenados na chave.
2. Meça qual percentual das entradas de produção coincide literalmente com a chave (ex.: respostas diretas vs. cadeias `CNAME`) para confirmar o retorno do caso comum.
3. Troque o campo sempre alocado por `Option<Box<T>>` (assim `None` custa 0 bytes no heap e 0 bytes extras de tag via otimização de nicho) e normalize na inserção.
4. Exija que chamadores passem `&CacheKey` (ou uma view de lookup combinando `(&CacheKey, &CacheEntry)`) para que registros não autocontidos não possam ser usados sem contexto.

- **Onde usar:** Qualquer cache chave-valor onde registros filhos compartilham um identificador derivado da chave (domínio, tenant ID, host de URL, chave de partição) na grande maioria das entradas e a chave está sempre disponível no lookup.
- **Quando evitar:** APIs que frequentemente destacam e repassam objetos `Record` individuais muito depois de a chave ter sido descartada, ou cargas onde o campo filho difere da chave em >50% dos registros.
- **Verificação:** Escreva testes unitários cobrindo tanto respostas `A` diretas (`owner.is_none()`) quanto cadeias `CNAME` (`owner.is_some()` preservando o domínio de destino exatamente, incluindo regras de canonicalização), além de `size_of::<Option<Box<Name>>>() == size_of::<usize>()`.

### Trade-Offs

- **`Record` não autocontido (`Option<Box<Name>>`) vs. `Record` autocontido?** Abrir mão de ser 100% autocontido acopla a leitura de `Record` à `CacheKey`, restringindo um pouco onde um `Record` solto pode circular, mas elimina uma alocação no heap por registro correspondente em centenas de bilhões de entradas.
- **Elisão pela chave (`Option<Box<Name>>`) vs. ponteiros de compressão de 2 bytes da RFC 1035?** Ponteiros da RFC 1035 comprimem até sufixos parciais (`www` + ponteiro para `example.com`), mas exigem múltiplos saltos de offset no caminho quente; `Option<Box<Name>>` captura a maior parte da duplicação com um único desvio e zero loops de desreferência.

### Erros Comuns e Anti-Padrões

- Insistir em objetos de domínio 100% autocontidos dentro de um cache interno de alta cardinalidade mesmo quando a chave de busca pai existe obrigatoriamente em todo caminho de leitura.
- Reutilizar truques de compressão de rede (como cadeias de ponteiros da RFC 1035) diretamente em estruturas quentes de lookup em memória sem medir o custo de CPU de seguir ponteiros.

### Conexões no Cérebro

- **[updates] philosophy-design** (better-together-or-better-apart): Demonstra um caso concreto de sistemas onde acoplar a resolução do registro filho à `CacheKey` pai supera a independência estrita do objeto porque ambos são sempre acessados juntos no caminho quente.
- **[confirms] arch-hard-parts** (no-best-practices): Confirma a lição central de SAHP: 'todo registro de domínio deve ser autocontido' não é uma boa prática universal — é um trade-off contra alocações de heap e consumo de memória em escala de frota.

---

## 4. Assimetria de Enums (`NAPTR` vs. `A`/`AAAA`), Boxing de Variantes e os Custos Ocultos do jemalloc e da Localidade

- **Seção original:** Enum sizing, Boxing the variants & The costs of boxing
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/cloudflare-dns-cache-100tb-memory#enum-sizing-and-boxing-tradeoffs

> **Em linguagem simples:** Um enum em Rust tem sempre o tamanho da sua maior variante: uma variante rara `NAPTR` de 136 bytes inflava o `RecordData` para 144 bytes, desperdiçando >120 bytes em cada registro `A` (4 bytes) e `AAAA` (16 bytes), que somam >80% do tráfego. Encaixotar variantes grandes com `Box` encolheu o enum para 24 bytes — mas expôs dois custos de segunda ordem: arredondamento de size-classes do jemalloc (ex.: `MX` de 40 bytes arredondado para 48) e dispersão no heap prejudicando a localidade de cache da CPU.

### Teoria Completa e Raciocínio

Enums em Rust são tipos soma marcados por tag: toda instância reserva espaço para o discriminante mais o tamanho em bytes da maior variante (arredondado pelo alinhamento), independentemente de qual variante esteja ativa — assim como `Option<T>` ocupa o mesmo espaço sendo `Some(T)` ou `None`. Modelar payloads de registros DNS como um enum plano (`RecordData::A(Ipv4Addr)`, `Aaaa(Ipv6Addr)`, `Txt(Txt)`, `Naptr(Naptr)`, `Svcb(Svcb)` etc.) parece limpo e idiomático até você inspecionar a maior variante. No Big Pineapple, `NAPTR` armazena três campos de texto de tamanho variável, um nome de domínio e dois inteiros, totalizando 136 bytes. Somando a tag da variante e o padding de alinhamento, toda instância de `RecordData` chegava a 144 bytes.

Cruzar esses 144 bytes com a distribuição real de tráfego revelou um desperdício gigantesco: um registro `A` precisa de apenas 4 bytes (`Ipv4Addr`) e um `AAAA` de 16 bytes (`Ipv6Addr`), mas `A` e `AAAA` juntos representam mais de 80% do tráfego DNS da Cloudflare. Assim, a vasta maioria dos registros desperdiçava mais de 120 bytes de padding vazio cada — multiplicado por vários registros em cada entrada do cache. A quarta otimização da Cloudflare encaixotou com `Box` as variantes maiores e menos comuns (`Txt(Box<Txt>)`, `Naptr(Box<Naptr>)`, `Svcb(Box<Svcb>)` etc.), mantendo inline apenas as variantes minúsculas e frequentíssimas `A(Ipv4Addr)` e `Aaaa(Ipv6Addr)`. Isso derrubou `RecordData` de 144 bytes para 24 bytes — economizando na hora 120 bytes por registro `A` e `AAAA`. Até tipos menores encaixotados como `TXT` e `CNAME` saíram ganhando (enum de 24 bytes + alocação no heap do tamanho real em vez de um enum com 144 bytes de padding). Apenas `NAPTR` passou a custar um pouco mais (ponteiro de 8 bytes + overhead de alocação), uma troca excelente por ser raríssimo.

Em vez de parar na correção clássica do Clippy (`large_enum_variant`), a Cloudflare analisou os dois custos ocultos introduzidos pelo boxing. O primeiro é o arredondamento de classes de tamanho do alocador: o Big Pineapple usa jemalloc (projetado para cargas multithread com muitas alocações), que agrupa pedidos em bins de tamanho fixo. Enquanto um `TXT` de 32 bytes encaixa exatamente no bin de 32 bytes sem sobra, um registro `MX` que pede 40 bytes é arredondado para o bin de 48 bytes, desperdiçando silenciosamente 8 bytes por registro. O segundo é a piora da localidade de memória na CPU: sem boxing, todos os valores de enum de uma entrada ficavam em uma única alocação contígua; com boxing, cada payload encaixotado mora em uma região separada do heap. Lê-lo exige seguir um ponteiro que frequentemente cai longe do resto da entrada, obrigando a CPU a buscar uma nova linha de cache. Com milhões de entradas por instância, dados encaixotados ficam espalhados pelo heap. Nenhum dos dois custos era catastrófico isoladamente, mas ambos motivaram diretamente a quinta e mais forte otimização.

### Princípio e Regra

- **Trate o Boxing de Enums como Etapa Intermediária Quando a Dispersão no Heap Importa:** Sempre elimine o inchaço causado por variantes grandes em enums de estruturas quentes, mas meça o arredondamento de size-classes do jemalloc e os cache misses por perseguição de ponteiros antes de aceitar `Box<Variant>` como representação final. *(O boxing remove rapidamente o padding inline catastrófico (144 B → 24 B), mas troca desperdício interno do enum por arredondamento de bins do alocador e linhas de cache fragmentadas em cada variante encaixotada.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Enums em Rust são tipos soma dimensionados pela maior variante mais tag e padding (ilustrado com `Option<T>` e `RecordData`).
- `NAPTR` é a maior variante de `RecordData` com 136 bytes (três campos de texto de tamanho variável, um nome de domínio e dois inteiros), elevando o enum `RecordData` inteiro para 144 bytes.
- `A` precisa de 4 bytes e `AAAA` precisa de 16 bytes; juntos somam mais de 80% do tráfego, desperdiçando >120 bytes por registro em padding.
- Encaixotar variantes maiores (`Txt(Box<Txt>)`, `Naptr(Box<Naptr>)`, `Svcb(Box<Svcb>)`) mantendo `A` e `AAAA` inline reduz `RecordData` para 24 bytes (economizando 120 bytes por `A`/`AAAA`, beneficiando `TXT`/`CNAME` e custando um pouco mais no raro `NAPTR`).
- Dois custos do boxing: (1) o jemalloc arredonda alocações para bins de tamanho fixo (`TXT` de 32 bytes -> bin de 32 bytes = 0 desperdício; `MX` de 40 bytes -> bin de 48 bytes = 8 bytes desperdiçados); (2) má localidade de memória — cada variante encaixotada fica em uma região separada do heap, exigindo perseguição de ponteiros e buscas extras de linha de cache da CPU em milhões de entradas.

**O que inferimos para engenharia:**
- Note por que o enum `RecordData` encaixotado ficou com 24 bytes em vez de 16: `Ipv6Addr` ocupa 16 bytes e os ponteiros `Box<T>` impõem alinhamento de 8 bytes, logo 16 bytes de payload + 1 byte de tag discriminante arredondam para o múltiplo seguinte de 8 bytes = 24 bytes.
- Ativar o lint `clippy::large_enum_variant` no CI pega distorções grosseiras cedo, mas times com caches de alta cardinalidade ainda precisam cruzar o tamanho das variantes com histogramas reais de tráfego, já que mesmo 8 bytes extras custam terabytes na frota.

*O trecho diagnóstico de desperdício ponderado por tráfego abaixo é uma criação original mostrando como identificar assimetrias estilo `NAPTR` e arredondamento de bins do jemalloc antes de escolher entre boxing e buffers compactados.*

### Exemplo Prático (Exemplo Criado para Ensino): Auditoria de Inchaço de Enum Ponderado por Tráfego e Size-Classes do jemalloc

- **Cenário:** Um parser de protocolo guarda em cache um enum Rust com 12 variantes onde duas variantes pequenas cobrem 85% do tráfego e uma variante rara de metadados passa de 128 bytes.
- **Implementação:** Adicione um teste diagnóstico verificando o tamanho total do enum e comparando o payload de cada variante com o tamanho do enum e com as classes de 8/16/32/48/64 bytes do jemalloc.

```text
use std::mem::size_of;
use std::net::{Ipv4Addr, Ipv6Addr};

enum RecordDataBoxed {
    A(Ipv4Addr),          // 4 B inline -> 24 B enum (was 144 B)
    Aaaa(Ipv6Addr),       // 16 B inline -> 24 B enum (was 144 B)
    Txt(Box<[u8; 32]>),   // 24 B enum + 32 B jemalloc bin (0 B bin waste)
    Mx(Box<[u8; 40]>),    // 24 B enum + 48 B jemalloc bin (8 B bin waste!)
}

fn jemalloc_small_bin(bytes: usize) -> usize {
    [8, 16, 32, 48, 64, 80, 96, 112, 128]
        .into_iter().find(|&b| b >= bytes).unwrap_or(bytes)
}

#[test]
fn audit_enum_and_bin_rounding() {
    assert_eq!(size_of::<RecordDataBoxed>(), 24);
    assert_eq!(jemalloc_small_bin(32) - 32, 0); // TXT: 0 B rounding waste
    assert_eq!(jemalloc_small_bin(40) - 40, 8); // MX: 8 B rounding waste -> candidate for packed buffer
}
```

- **Resultado:** Quantifica tanto o padding inline salvo pelo boxing (120 B/registro em `A`/`AAAA`) quanto o desperdício residual de arredondamento do jemalloc (ex.: 8 B em `MX` de 40 bytes), revelando o ponto exato de evoluir do boxing para um buffer contíguo.

### Como Aplicar Passo a Passo

1. Verifique `std::mem::size_of` (e `-Zprint-type-sizes` em nightly ou `clippy::large_enum_variant`) em todo enum armazenado dentro de coleções em cache.
2. Compare o tamanho do payload de cada variante com a fatia real de tráfego em produção para detectar gigantes raros adicionando padding a variantes frequentes.
3. Como passo rápido e de baixo risco, mantenha inline as variantes pequenas/comuns e aplique `Box<T>` nas grandes/raras, validando que o tamanho do enum cai para a meta (ex.: 16 ou 24 bytes).
4. Se variantes encaixotadas ainda representarem uma parcela relevante do tráfego (ex.: 19%+ de `TXT`/`MX`/`CNAME`), meça arredondamento de bins do jemalloc e misses de cache L2/L3 para avaliar a migração para um buffer contíguo compactado.

- **Onde usar:** Qualquer representação via tagged-union ou tipo soma em Rust/C++ para mensagens heterogêneas de protocolo, nós de AST, eventos ou registros de cache com tamanhos e frequências assimétricas.
- **Quando evitar:** Enums em que todas as variantes têm tamanhos parecidos (<=16–24 bytes) ou enums efêmeros apenas na stack onde o boxing adicionaria overhead desnecessário de alocação no heap no caminho crítico.
- **Verificação:** Confirme que `size_of::<RecordData>()` caiu para o teto esperado (ex.: 24 bytes), valide o total de bytes alocados por entrada no benchmark e verifique se a latência de busca das variantes encaixotadas apresentou regressão por cache miss.

### Trade-Offs

- **Enum plano sem boxing vs. variantes seletivamente encaixotadas com `Box`?** Enums planos maximizam contiguidade mas obrigam cada registro `A` de 4 bytes a pagar 144 bytes pelo `NAPTR`; o boxing seletivo corta 120 bytes/registro em >80% do tráfego adicionando pequeno custo de ponteiro/alocador nas variantes mais raras.
- **Parar em `Box<Variant>` vs. avançar para um buffer contíguo de bytes?** `Box<Variant>` é uma mudança pequena e local que preserva pattern matching tipado, enquanto um buffer compactado exige lógica própria de codificação/iteração — valendo a pena quando o arredondamento do jemalloc e a perseguição de ponteiros ainda custam caro na frota.

### Erros Comuns e Anti-Padrões

- Adicionar uma variante rara e grande diretamente em um enum de alta cardinalidade sem encaixotá-la, multiplicando silenciosamente o uso de RAM em todas as variantes comuns.
- Assumir que `Box<T>` consome apenas `size_of::<T>()` bytes no heap ignorando o arredondamento de classes do alocador (ex.: 40 B → 48 B no jemalloc) e misses de cache L1/L2 por ponteiros espalhados.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Exemplifica análise iterativa de trade-offs: resolver o padding de primeira ordem do enum com `Box<T>` revelou custos de segunda ordem de arredondamento do jemalloc e localidade, guiando o passo arquitetural seguinte.
- **[confirms] philosophy-design** (designing-for-performance): Mostra como compreender a hierarquia de memória (bins do alocador e linhas de cache da CPU) revela armadilhas estruturais de performance invisíveis na camada de sintaxe de alto nível.

---

## 5. Layout Híbrido de Metadados Estruturados + `Box<[u8]>` Contíguo em Wire Format e Inserção com Scratchspace Reutilizável

- **Seção original:** Storing records in wire format
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/cloudflare-dns-cache-100tb-memory#hybrid-wire-format-and-scratchspace

> **Em linguagem simples:** Fazer cache de mensagens DNS inteiras em wire format falha diante da filtragem condicional de DNSSEC (flag `DO`) e do custo de re-parsing. Em vez disso, a Cloudflare manteve os metadados de `Record` estruturados (`Box<[Record]>`) e empacotou todos os payloads em um único buffer contíguo `Box<[u8]>` com prefixo de tamanho — viabilizando cópia direta de bytes na leitura (-5% de latência) e inserções com uma única alocação via scratchspace reutilizável (+13% de vazão de inserção).

### Teoria Completa e Raciocínio

Depois de expor o arredondamento do alocador e o espalhamento no heap das variantes encaixotadas, uma próxima ideia intuitiva seria guardar a resposta DNS inteira em wire format e apenas remendar campos por cliente (como o ID da mensagem) a cada lookup. A Cloudflare rejeitou explicitamente o cache de mensagens inteiras em wire format por dois motivos concretos. Primeiro, registros DNSSEC só são incluídos quando o cliente marca a flag `DO` (DNSSEC OK): guardar o pacote inteiro obrigaria a armazenar duas versões em cache (com e sem DNSSEC) ou filtrar e remover registros DNSSEC de uma mensagem já montada a cada consulta sem `DO`. Segundo, mensagens inteiras em wire format trazem custo de re-parsing em cada lookup que a abordagem estruturada evitava.

A Cloudflare encontrou um meio-termo muito superior: manter a entrada de cache e os metadados de cada registro (`owner`, `class`, `ttl`, `rtype`) como campos estruturados em `Box<[Record]>`, substituindo o enum `RecordData` e todas as alocações encaixotadas por um único buffer contíguo `Box<[u8]>` onde cada payload é gravado como um prefixo de tamanho de 2 bytes seguido imediatamente pelos seus bytes crus em wire format DNS. Isso elimina simultaneamente o enum de 24 bytes por registro, todas as alocações individuais de `Box`, o arredondamento por registro no jemalloc e o espalhamento no heap — compactando todos os payloads lado a lado para excelente localidade de cache da CPU. O trade-off deliberado é perder indexação aleatória O(1) nos payloads: a leitura precisa iterar sequencialmente pelo buffer com prefixos de tamanho. Embora isso adicione pequena complexidade a recursos como rotação round-robin de registros `A`/`AAAA`, a contagem de registros por entrada é pequena (1–4 no tráfego típico), tornando o custo da varredura sequencial desprezível.

O layout híbrido trouxe um ganho expressivo no caminho crítico de leitura. Antes, montar uma resposta DNS de saída exigia serializar cada registro Rust parseado campo por campo de volta para wire format. Com bytes já codificados em `Box<[u8]>`, a Cloudflare copia os bytes diretamente para a mensagem de saída nos tipos `A`, `AAAA`, `TXT` e em todos os tipos DNSSEC — pulando a serialização por completo. Apenas registros cujos payloads contêm nomes de domínio (`CNAME`, `NS`, `MX` e `SOA`) ainda precisam ser parseados na leitura para aplicar compressão de nomes DNS no pacote de saída. Como os tipos elegíveis à cópia direta representam a imensa maioria do tráfego, somar cópia direta com localidade contígua de memória reduziu a latência de busca em 5% nos benchmarks apenas com esta mudança.

Igualmente engenhosa é a forma como a Cloudflare grava registros de tamanho variável no `Box<[u8]>` imutável sem desperdício no alocador. Como o tamanho total em bytes só é conhecido após serializar todos os registros, construir um `Vec<u8>` novo por entrada e encolhê-lo corre o risco de desperdício no alocador (que frequentemente não consegue reaproveitar a cauda livre de um `Vec<u8>` encolhido) além de realocações repetidas. Em vez disso, a Cloudflare serializa em um buffer scratchspace reutilizável que persiste entre inserções — já crescido por escritas anteriores, raramente precisando realocar. Terminada a serialização no scratchspace, aloca-se um único `Box<[u8]>` do tamanho exato e faz-se `memcpy` dos bytes para dentro dele. Substituir alocações individuais por registro por uma única alocação exata (evitando desperdício de cauda de `Vec<u8>`) elevou a vazão de inserção em 13% isoladamente.

### Princípio e Regra

- **Separe Metadados Quentes de Payloads Pré-Codificados Contíguos com Alocação via Scratchspace:** Mantenha campos de filtragem e roteamento estruturados, empacote payloads de tamanho variável em um único `Box<[u8]>` contíguo em wire format com prefixo de tamanho para leituras por cópia direta e monte-os em um scratchspace persistente antes de um único `memcpy` exato. *(A representação híbrida captura a compactação e a velocidade sem serialização do wire format sem perder filtragem por registro (como DNSSEC `DO`), enquanto scratchspace-para-`Box<[u8]>` elimina tanto alocações por item quanto sobras de cauda ao encolher `Vec`.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Fazer cache da mensagem completa em wire format tem desvantagens porque registros DNSSEC só entram quando o cliente define a flag `DO` (obrigando a duas variantes ou filtragem de pacote já montado) e exige parsing da mensagem completa no lookup.
- Meio-termo: manter entrada e metadados dos registros (`Box<[Record]>`) estruturados e armazenar todos os dados dos registros em um único `Box<[u8]>` onde cada registro tem prefixo de tamanho de 2 bytes seguido de seus bytes crus codificados.
- Trade-off: perde indexação aleatória e exige iteração sequencial no buffer, adicionando pequena complexidade na rotação round-robin de `A`/`AAAA`, mas com custo desprezível devido ao pequeno número de registros por entrada.
- Cópia direta na leitura: `A`, `AAAA`, `TXT` e todos os tipos DNSSEC copiam seus bytes codificados diretamente para a mensagem de saída; apenas tipos contendo nomes de domínio (`CNAME`, `NS`, `MX`, `SOA`) ainda exigem parsing para aplicar compressão de nomes DNS. Somado à melhor localidade, reduziu a latência de busca em 5% nos benchmarks.
- Caminho de inserção: escrever em um buffer scratchspace reutilizável persistente entre inserções (raramente realocando), depois alocar um único `Box<[u8]>` exato e fazer `memcpy` — trocando alocações individuais por uma só alocação e evitando desperdício na cauda de `Vec<u8>` encolhido; elevou a vazão de inserção em 13% isoladamente.

**O que inferimos para engenharia:**
- Em caches Rust multithread, o scratchspace reutilizável fica naturalmente por thread worker (`thread_local!` ou `&mut Vec<u8>` passado pelo loop do worker) sem exigir locks; impor um teto de capacidade retida (ex.: encolher se uma resposta anômala o inflou >64 KB) evita marcas d'água permanentes por thread.
- Separar metadados estruturados (`Box<[Record]>`) de bytes crus (`Box<[u8]>`) é uma divisão clássica de Structure-of-Arrays (SoA) / design orientado a dados que ainda permite que filtros (como pular DNSSEC quando `DO=0`) inspecionem apenas o array compacto de metadados.

*O empacotador com scratchspace e o iterador sequencial do buffer wire abaixo são criações originais ilustrando o layout `[u16 len][bytes crus]` em `Box<[u8]>` e o despacho entre cópia direta e compressão de nomes da Cloudflare.*

### Exemplo Prático (Exemplo Criado para Ensino): Empacotador com Scratchspace e Leitor Sequencial de Cópia Direta para `Box<[u8]>`

- **Cenário:** Você precisa armazenar em cache de 1 a 4 registros DNS de tamanho variável por entrada com 1 alocação exata no heap na inserção e zero re-serialização para `A`/`AAAA`/`TXT`/DNSSEC no lookup.
- **Implementação:** Limpe um `Vec<u8>` scratch reutilizável, grave `[len: u16][bytes rdata]` para cada registro, copie a fatia exata para `Box<[u8]>` (`scratch.as_slice().into()` -> uma única alocação exata + `memcpy`) e percorra pares `(meta, bytes)` sequencialmente no lookup.

```text
pub fn pack_rdata(scratch: &mut Vec<u8>, raw_records: &[&[u8]]) -> Box<[u8]> {
    scratch.clear(); // Reuses grown capacity across inserts (rarely reallocates)
    for rdata in raw_records {
        let len = u16::try_from(rdata.len()).expect("DNS RDATA fits in u16");
        scratch.extend_from_slice(&len.to_le_bytes());
        scratch.extend_from_slice(rdata);
    }
    // Single exact-sized heap allocation + memcpy; avoids Vec shrink tail waste
    scratch.as_slice().into()
}

pub fn iter_packed<'a>(mut buf: &'a [u8]) -> impl Iterator<Item = &'a [u8]> + 'a {
    std::iter::from_fn(move || {
        if buf.len() < 2 { return None; }
        let len = u16::from_le_bytes([buf[0], buf[1]]) as usize;
        let (payload, rest) = buf[2..].split_at(len);
        buf = rest;
        Some(payload)
    })
}
// On lookup: for (meta, raw) in entry.meta.iter().zip(iter_packed(&entry.data)) {
//   if !do_flag && meta.is_dnssec() { continue; }
//   match meta.rtype {
//     Rtype::Cname | Rtype::Ns | Rtype::Mx | Rtype::Soa => write_with_name_compression(out, raw),
//     _ => out.extend_from_slice(raw), // Direct copy for A, AAAA, TXT, DNSSEC
//   }
// }
```

- **Resultado:** Substitui N alocações encaixotadas por 1 alocação contígua exata, elimina serialização campo por campo na maioria das buscas (-5% de latência) e eleva a vazão de inserção (+13%) evitando redimensionamentos repetidos no heap.

### Como Aplicar Passo a Passo

1. Separe campos necessários para filtragem, TTL/expiração e roteamento (mantenha estruturados em `Box<[Meta]>`) dos payloads de tamanho variável que seguem quase intactos para a saída de rede.
2. Classifique os tipos de payload em cópia direta (bytes seguros para `memcpy` direto na resposta, ex.: `A`/`AAAA`/`TXT`/DNSSEC) vs. tipos dependentes de contexto (ex.: `CNAME`/`NS`/`MX`/`SOA` que exigem compressão de nomes).
3. Codifique todos os payloads em um único `Box<[u8]>` contíguo usando prefixos de tamanho fixo (`u16` quando limitados a <=64 KB) e valide o custo de iteração sequencial frente à contagem típica de itens.
4. Monte o buffer empacotado em um `Vec<u8>` scratchspace reutilizável por thread/worker (com teto de retenção) e finalize via `scratch.as_slice().into()` (`Box<[u8]>` exato com `memcpy`).

- **Onde usar:** Proxies de rede de alta vazão, caches DNS/HTTP/gRPC/Protobuf e motores de armazenamento onde os payloads são majoritariamente encaminhados em wire format enquanto metadados ainda guiam filtragem ou políticas por cliente.
- **Quando evitar:** Entradas com centenas ou milhares de registros exigindo acesso aleatório O(1) frequente por índice, ou cargas em que quase todo payload precisa ser mutado ou re-parseado profundamente em toda leitura.
- **Verificação:** Verifique se a rotação round-robin de `A`/`AAAA`, a filtragem DNSSEC `DO=0` vs. `DO=1` e a compressão RFC 1035 em respostas `CNAME`/`NS`/`MX`/`SOA` produzem saída de rede byte a byte idêntica à implementação anterior com enums parseados.

### Trade-Offs

- **Layout híbrido (metadados + `Box<[u8]>` wire) vs. cache da resposta inteira em wire format?** Fazer cache da resposta inteira em wire format economiza até os metadados em tráfego homogêneo, mas complica quando flags por cliente como DNSSEC `DO` variam — exigindo entradas duplicadas ou filtragem cara no pacote; o modelo híbrido mantém a filtragem barata e ainda entrega cópia direta para a maioria dos tipos.
- **Buffer sequencial com prefixo de tamanho vs. tabela de offsets para indexação aleatória O(1)?** A varredura sequencial exige um pouco mais de cuidado para rotação round-robin de `A`/`AAAA`, mas evita armazenar um array extra de offsets e tem custo desprezível de CPU porque entradas DNS têm poucos registros (1–4).

### Erros Comuns e Anti-Padrões

- Chamar `vec.shrink_to_fit()` após serializar dados variáveis em um `Vec<u8>` novo por entrada assumindo que o alocador sempre devolve a cauda livre sem desperdício.
- Fazer cache cego de mensagens inteiras serializadas sem auditar seções condicionais dependentes do cliente (como DNSSEC `DO` ou negociação de headers) que forçam duplicação de variantes.

### Conexões no Cérebro

- **[confirms] philosophy-design** (designing-for-performance): Ilustra o insight central de performance de Ousterhout: redesenhar a representação fundamental de dados ao redor do caminho crítico gera ganhos simultâneos em memória, velocidade de inserção (+13%) e velocidade de busca (-5%).
- **[confirms] philosophy-design** (decide-what-matters): Reflete o princípio de APOSD de separar o que domina o caminho quente (cópia direta de `A`/`AAAA`/`TXT`/DNSSEC) dos casos especiais menos frequentes (compressão de nomes em `CNAME`/`NS`/`MX`/`SOA`).

---

## 6. Rollout Escalonado em Produção, Análise de Platôs em Regime Permanente e Reinvestimento da RAM Liberada

- **Seção original:** The results
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/cloudflare-dns-cache-100tb-memory#production-rollout-and-steady-state-results

> **Em linguagem simples:** Ao longo de um rollout escalonado de sete semanas em produção (18 de maio a 6 de julho de 2026), a memória residente em regime permanente do Big Pineapple caiu 43% no p99 (9,3 GB → 5,3 GB) e 42% no p90 (6,5 GB → 3,8 GB), liberando ~100 TB de RAM na frota (= 130 servidores Gen 13), enquanto os benchmarks comprovaram 56% menos consumo por entrada, 58% menos alocações, +43% de vazão de inserção e -19% de latência de busca.

### Teoria Completa e Raciocínio

Para comprovar que a economia dos benchmarks se traduzia em queda real de memória de processo inteiro, a Cloudflare fez o rollout das cinco otimizações de forma incremental nos serviços do Big Pineapple entre 18 de maio de 2026 e 6 de julho de 2026. Como cada release introduziu uma ou mais mudanças de layout, a memória residente da frota caiu em degraus sucessivos em vez de despencar de uma vez. De forma crítica, interpretar gráficos de memória de cache exige considerar a dinâmica de recarga pós-cold-start: cada reinício de release zera o cache das instâncias, gerando quedas temporárias abruptas antes de o tráfego preencher o cache de volta ao regime permanente. A Cloudflare ressalta explicitamente que os platôs estáveis — e não os vales logo após o restart — representam o consumo real em estado estacionário.

Comparar os platôs em regime permanente antes de 18 de maio e depois de 6 de julho confirmou ganhos expressivos em todos os percentis: a memória residente p99 por instância caiu de 9,3 GB para 5,3 GB (redução de 43%), e a p90 caiu de 6,5 GB para 3,8 GB (redução de 42%), com instâncias de caches mais cheios colhendo a maior economia absoluta. Após a estabilização dos rollouts, o working-set agregado na frota global ficou cerca de 100 terabytes menor — equivalente à RAM de 130 servidores Gen 13 da Cloudflare.

O placar do benchmark controlado quantifica a transformação exata por trás desses números de produção: o footprint líquido por entrada caiu de 953 para 420 bytes (-56%), as alocações por entrada caíram de 1,1 KB para 461 bytes (-58%), a vazão de inserção saltou de 625.000 para 893.000 entradas/s (+43%) e a latência de busca caiu de 828 ns para 670 ns (-19%). Repare por que a queda de memória residente em produção (42%–43%) é menor que a queda do cache no benchmark (56%–58%): a memória residente total do processo soma o cache DNS com toda a memória fora do cache, diluindo o percentual pela base fixa do processo.

Por fim, a Cloudflare encara os 100 TB liberados não apenas como corte de custo de hardware, mas como margem de performance: o plano é reinvestir a memória liberada para aumentar a capacidade de entradas do cache sem elevar o consumo total de RAM — elevando diretamente a taxa de acertos (hit rate) e reduzindo o volume de consultas enviadas a servidores autoritativos upstream — enquanto segue explorando novas otimizações no cache.

### Princípio e Regra

- **Avalie Rollouts de Memória de Cache nos Platôs de Regime Permanente, Não nos Vales de Cold Start:** Meça otimizações de memória na frota comparando platôs de RSS após o aquecimento completo em múltiplos percentis (p90/p98/p99), descontando o RSS fora do cache, e decida deliberadamente entre economizar a RAM liberada ou reinvesti-la em maior capacidade de cache. *(Reinícios de deploy criam quedas enganosamente profundas enquanto os caches recarregam; platôs estáveis revelam a economia real de working-set e permitem dimensionar aumentos de capacidade com segurança.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O rollout começou em 18 de maio de 2026 e terminou em todos os serviços do Big Pineapple em 6 de julho de 2026; releases escalonados geraram quedas em degraus; platôs estáveis (não os vales iniciais pós-restart com cache vazio) representam o uso em regime permanente.
- Memória residente em produção: p99 caiu de 9,3 GB para 5,3 GB (-43%); p90 caiu de 6,5 GB para 3,8 GB (-42%); instâncias com caches mais cheios tiveram a maior economia absoluta; working-set agregado da frota caiu ~100 TB (= RAM de 130 servidores Gen 13).
- Tabela do benchmark: footprint líquido por entrada 953 B → 420 B (-56%); alocações por entrada 1,1 KB → 461 B (-58%); vazão de inserção 625.000 → 893.000 entradas/s (+43%); latência de busca 828 ns → 670 ns (-19%).
- A queda percentual em produção é menor que no benchmark porque a memória residente do processo inclui o cache e todos os outros dados do processo.
- Próximo passo: reinvestir a memória liberada para aumentar a capacidade do cache sem elevar o consumo de memória, melhorando hit rates e reduzindo o volume de consultas upstream.

**O que inferimos para engenharia:**
- Com a redução de 56% por entrada (953 B → 420 B), reinvestir a memória liberada até o teto original de RAM do cache permite teoricamente comportar >2× mais entradas (~2,27× mantendo os mesmos bytes de cache), trazendo ganho assimétrico de latência e redução de consultas upstream em cauda longa e PoPs pesados em ECS.
- Distribuir as cinco mudanças em múltiplos releases ao longo de 7 semanas em vez de um único deploy monolítico isola qualquer regressão sutil de protocolo ou alocador em um diff pequeno e fácil de reverter.

*O scorecard de verificação de rollout abaixo é um modelo original mostrando como reconciliar deltas por entrada do benchmark com platôs de RSS em regime permanente na produção e o cálculo de reinvestimento de capacidade.*

### Exemplo Prático (Exemplo Criado para Ensino): Reconciliando Economia do Benchmark com RSS em Regime Permanente e Reinvestimento de Capacidade

- **Cenário:** Após um rollout escalonado de otimização de cache, a liderança pergunta por que o RSS p99 caiu 43% se o benchmark prometeu 56%, e com quanta segurança dá para subir `max_entries`.
- **Implementação:** Modele `RSS_estavel = RSS_nao_cache + (entradas × bytes_por_entrada)` nos platôs pós-aquecimento (ignorando janelas de restart), valide o `RSS_nao_cache` implícito e calcule o novo teto seguro de `max_entries` com margem.

```text
STEADY-STATE ROLLOUT RECONCILIATION (EXAMPLE AT p99):
  Pre-rollout steady plateau  : 9.3 GB RSS  (953 B/entry benchmark)
  Post-rollout steady plateau : 5.3 GB RSS  (420 B/entry benchmark)
  Observed RSS reduction      : -4.0 GB (-43.0%)

  Implied cache share before  : 4.0 GB / 0.56 ≈ 7.14 GB cache + ~2.16 GB non-cache RSS
  Implied cache share after   : ~3.14 GB cache + ~2.16 GB non-cache RSS = 5.3 GB

  CAPACITY REINVESTMENT GATE:
  - Wait until cache occupancy >= 95% (past cold-start sawtooth refill)
  - Raise max_entries in +25% steps while tracking p99 RSS <= 8.5 GB safety budget
  - Verify cache hit rate climbs and upstream query QPS drops per step
```

- **Resultado:** Explica quantitativamente a diferença entre benchmark e RSS para stakeholders e converte a memória liberada em ganho medido de hit rate sem risco de OOM.

### Como Aplicar Passo a Passo

1. Entregue mudanças de layout de memória em releases incrementais (uma otimização por release) para que cada degrau de platô seja atribuível e reversível de forma independente.
2. Anote dashboards de RSS da frota (`p90`, `p98`, `p99`) com marcadores de release e aguarde o preenchimento completo do cache antes de medir os deltas em regime permanente.
3. Reconcilie reduções percentuais do cache no benchmark com o RSS total do processo separando a memória base fora do cache do working-set do cache.
4. Decida explicitamente se vai colher a RAM liberada (menos servidores / instâncias menores) ou reinvesti-la em um `max_entries` maior para elevar hit rates e reduzir carga upstream.

- **Onde usar:** Rollouts em produção de qualquer otimização de cache ou indexação de alto consumo de memória em frotas distribuídas.
- **Quando evitar:** Evite tirar conclusões de gráficos de apenas uma hora após o deploy em caches grandes cujo tempo de aquecimento/preenchimento leva horas ou dias.
- **Verificação:** Confirme que os platôs de RSS p90, p98 e p99 permanecem estáveis por pelo menos um ciclo completo de expulsão do cache após o release final, sem aumento na latência p99 de busca nem na taxa de erros.

### Trade-Offs

- **Colher os 100 TB como economia de hardware vs. reinvestir em maior capacidade de cache?** Colher a RAM reduz CapEx da frota imediatamente, enquanto reinvestir em maior `max_entries` nos mesmos servidores eleva o hit rate e reduz tráfego upstream autoritativo e latência de cauda — caminho escolhido pela Cloudflare.
- **Rollout escalonado em várias semanas vs. um único release big-bang?** Releases escalonados levam mais tempo (18/05 → 06/07) e geram múltiplos ciclos de recarga pós-cold-start, mas entregam atribuição limpa por otimização e reduzem drasticamente o raio de impacto em infraestrutura DNS crítica.

### Erros Comuns e Anti-Padrões

- Declarar vitória olhando para o vale de RSS logo após o reinício com cache vazio em vez de aguardar os platôs estáveis depois que os caches recarregam.
- Esperar que a queda percentual do RSS do processo inteiro iguale o percentual do benchmark isolado do cache, ignorando a memória fixa fora do cache.

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Demonstra governança real de características de memória e latência: telemetria de produção em regime permanente em múltiplos percentis (`p90`/`p98`/`p99`) validando benchmarks controlados.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): O rollout escalonado em múltiplos releases ao longo de 7 semanas encarna contenção pragmática de risco em infraestrutura global crítica da internet.

---

## Diagramas e Modelos Visuais

### Figure 8 (Inspected Diagram — 8.png) — Layout Híbrido de Metadados Estruturados (`Box<[Record]>`) + Buffer Contíguo em Wire Format (`Box<[u8]>`)

- **O que mostra:** Um layout de memória em duas camadas onde metadados estruturados por registro (`owner`, `class`, `ttl`, `rtype`) vivem em um array compacto `Box<[Record]>`, enquanto todos os payloads de tamanho variável ficam sequencialmente dentro de um único buffer contíguo `Box<[u8]>`, cada um precedido por um prefixo de tamanho de 2 bytes.
- **Como ler:** Associe cada caixa estruturada `Record[i]` no topo verticalmente à sua fatia `[len 2B | bytes codificados]` na tira contígua `Box<[u8]>` abaixo, lendo da esquerda para a direita por iteração sequencial (sem ponteiros por registro nem alocações encaixotadas no heap).
- **Insight central:** Separar metadados estruturados de um único buffer wire contíguo com prefixo de tamanho elimina tanto o padding de 144 bytes do enum quanto as penalidades de jemalloc/cache-miss do boxing, destravando leituras por cópia direta (-5% de latência) e inserções com alocação única via scratchspace (+13% de vazão).

```text
record metadata: Box<[Record]>  (structured fields for filtering, TTL, rtype)
+--------------------+  +--------------------+  +-----------------------+
| Record[0]          |  | Record[1]          |  | Record[2]             |
| owner: None        |  | owner: None        |  | owner: Some(...)      |
| class: IN          |  | class: IN          |  | class: IN             |
| ttl:   300         |  | ttl:   300         |  | ttl:   300            |
| rtype: A           |  | rtype: TXT         |  | rtype: CNAME          |
+---------+----------+  +---------+----------+  +-----------+-----------+
          |                       |                         |
          v                       v                         v
record data: Box<[u8]>  (single exact heap allocation via reusable scratchspace)
+------+-------------+------+-----------------+------+------------------+
| len  | A           | len  | TXT             | len  | CNAME            |
| 2 B  | 4 enc bytes | 2 B  | encoded bytes   | 2 B  | encoded bytes    |
+------+-------------+------+-----------------+------+------------------+
  [direct memcpy]         [direct memcpy]       [parse for compression]
----------------------> sequential iteration (1 contiguous buffer) ----->
```

### Figure 9 (Inspected Chart — 9.png) — Rollout Escalonado da Memória Residente do Big Pineapple em Produção (p90 / p98 / p99)

- **O que mostra:** Três meses (20/04 a 19/07/2026) de memória residente do Big Pineapple nos percentis p90, p98 e p99, delimitados por marcadores verticais pontilhados no início do rollout (18/05) e na conclusão em toda a frota (06/07), ilustrando quedas em degraus dos platôs de regime permanente pontuadas por breves vales de restart em cold start.
- **Como ler:** Compare os platôs superiores estáveis antes de 18/05 com os platôs estabilizados após 06/07 (ignorando os mergulhos bruscos quando instâncias reiniciadas começam com cache vazio e recarregam). Observe o p99 caindo de 9,3 GB para 5,3 GB (-43%) e o p90 caindo de 6,5 GB para 3,8 GB (-42%).
- **Insight central:** Os platôs estáveis de RSS — e não os vales transitórios pós-deploy com cache vazio — comprovam ~100 TB de economia real de working-set na frota, equivalentes à RAM de 130 servidores Gen 13.

```text
RSS (GiB)   Big Pineapple Resident Memory (p90 / p98 / p99)
10.0 |                     | May 18 (Start)                     | Jul 6 (Done)
 9.3 |..____   ____        :                                    :
 8.5 |     \_/    \___    :  p99 (~9.3 -> 5.3 GB, -43%)        :
 7.5 |  ____   ____   \   :  /\    ___                         :
 6.5 | /    \_/    \   \__:_/  \__/   \___   ____   ____       :
 5.3 |/ p90 (~6.5 GB)\     :              \_/    \_/    \___    :  ____  p99 ~5.3 GB
 4.5 |                \____:      ___   ___   ___   ___     \___:_/    \ p98 ~4.8 GB
 3.8 |                     :_____/   \_/   \_/   \_/   \_______ :  ____  p90 ~3.8 GB
 2.5 |  (cold-start dips)  :  (stepped multi-release plateaus)  : (steady state)
     +---------------------+------------------------------------+-----------> Date
    04/20                05/18                                07/06       07/19
```

## As Cinco Otimizações Sucessivas de Layout de Memória no Cache DNS Big Pineapple

| Etapa | Mudança | Desperdício Eliminado | Impacto Medido | Principal Trade-Off |
| --- | --- | --- | --- | --- |
| 1. Congelar Coleções | `Vec<T>`/`String` → `Box<[T]>`/`Box<str>` (8 campos/entrada) | Campo capacity de 8 B/campo + slots sobrando no heap | 64 B/entrada na struct + folga no heap; >15 TB na frota | Entradas ficam imutáveis após criação (já era verdade no cache) |
| 2. Achatar Listas e Alinhar | 3 listas de seção → 1 lista + dois offsets `u16` + bitflag | Dois cabeçalhos `Box<[T]>` de 16 B + padding de alinhamento | 28 B/entrada pelos offsets + bônus de redução de padding | Exige construção ordenada das seções e limite de `u16` |
| 3. Omitir Owner | `Record.owner` → `Option<Box<Name>>` (`None` = `CacheKey.qname`) | Alocações duplicadas de domínio completo no heap | Zero alocação de owner para a maioria dos registros | `Record` deixa de ser autocontido (depende da `CacheKey` na leitura) |
| 4. Boxing de Variantes Grandes | Manter `A`/`AAAA` inline; `Box` em `Txt`/`Naptr`/`Svcb` | `NAPTR` de 136 B inflando enum para 144 B em >80% do tráfego | `RecordData` 144 B → 24 B (-120 B por `A`/`AAAA`) | Introduz arredondamento jemalloc (40→48 B `MX`) e dispersão no heap |
| 5. Wire Híbrido + Scratchspace | Metadados `Box<[Record]>` + 1 `Box<[u8]>` `[2B len][cru]` via scratchspace | Overhead de enum, alocações `Box`, arredondamento jemalloc, cauda de `Vec` | -5% latência de busca (cópia direta), +13% inserção; total -56% footprint / ~100 TB | Perde indexação O(1) (varredura sequencial no round-robin); ainda faz parsing de `CNAME`/`NS`/`MX`/`SOA` |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-08-27): Confirma a tese de Ousterhout com evidência Rust em escala de frota em 2026: redesenhar representações fundamentais de dados em torno do caminho crítico (eliminando campos de capacidade, inchaço de enums e boxes espalhados em favor de buffers contíguos) ganha espaço (-56%, ~100 TB) e velocidade (+43% inserção, -19% busca) simultaneamente em vez de trocar um pelo outro.
- **[UPDATES] philosophy-design#better-together-or-better-apart** (2026-08-27): Atualiza a diretriz de coesão para caches de bilhões de entradas: abrir mão deliberadamente da autonomia estrita de objetos filhos (`Record.owner: Option<Box<Name>>` resolvido via `CacheKey`) e separar metadados de bytes crus (`Box<[Record]>` + `Box<[u8]>`) elimina overhead massivo de heap sempre que o contexto da chave é garantido em toda leitura.
- **[CONFIRMS] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-08-27): Confirma a disciplina de medição de FSA2: combinar microbenchmark ponderado com alocador customizado e platôs de RSS em produção em múltiplos percentis (`p90`/`p98`/`p99`) evita enganos causados por `size_of`, memória fixa fora do cache ou vales de cold start pós-restart.
- **[CONFIRMS] arch-hard-parts#build-your-own-trade-off-analysis** (2026-08-27): Confirma a metodologia iterativa de trade-offs de SAHP: encaixotar variantes grandes do enum resolveu o padding de 144 bytes do `NAPTR` (-120 B em `A`/`AAAA`), mas revelou custos de segunda ordem de arredondamento de bins do jemalloc e dispersão em cache — conduzindo diretamente à arquitetura híbrida superior com wire format e scratchspace.
