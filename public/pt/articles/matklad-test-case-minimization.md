# ART-39 · Em 256 Linhas ou Menos: Minimização de Casos de Teste

> Como um Gerador Finito de Números Aleatórios de 256 linhas (FRNG.zig) e uma busca binária adaptativa em processo isolado transformam qualquer simulação aleatória com asserções em um minimizador agnóstico de contraexemplos — sem shrinkers estruturais.

- **Autor / Organização:** Matklad · Matklad
- **Publicado em:** 2026-04-20
- **Trilha:** Confiabilidade de Sistemas
- **Fonte Original:** https://matklad.github.io/2026/04/20/test-case-minimization.html
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/matklad-test-case-minimization
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 14/16 extracted (1 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Frameworks de property-based testing (PBT) e fuzzing costumam parecer pilhas pesadas de nível acadêmico, exigindo geradores estruturais customizados, shrinkers específicos por tipo, mutadores genéticos ou daemons cliente-servidor. Ao prototipar sistemas com estado complexos como um algoritmo de consenso num fim de semana, simulações aleatórias facilmente disparam falhas muito adiante na execução (ex.: no milionésimo passo com 16 KiB de entropia), deixando engenheiros afogados em rastros gigantes e difíceis de depurar.
- **Público-alvo:** Engenheiros de sistemas, desenvolvedores de sistemas distribuídos e bancos de dados escrevendo simulações determinísticas, engenheiros de confiabilidade avaliando complexidade essencial vs. acidental em bibliotecas de PBT/fuzzing e praticantes de Zig buscando padrões idiomáticos de `comptime` e `std.Io`.
- **Argumento central:** Se toda decisão aleatória de uma simulação vier de um slice finito de bytes (`FRNG`) que dispara `OutOfEntropy` ao se esgotar, o tamanho em bytes desse slice passa a ser uma métrica universal e agnóstica de complexidade do teste. Em vez de construir shrinkers estruturais ou mutar entradas que falharam, um driver externo pode fazer busca binária pelo menor tamanho de entropia que ainda derruba o sistema apenas gerando slices aleatórios novos a partir de pares `(size, seed)` — entregando altíssima relação potência-peso em 256 linhas de código.
- **Progressão:** O artigo começa com a história de um fim de semana testando uma variação de consenso que motivou uma biblioteca DIY de PBT em 256 linhas, constrói o `FRNG.zig` a partir de uma única função base `bytes` até inteiros limitados sem viés e o helper `index` (~40% do orçamento), acrescenta simulação com estado usando reflexão `comptime` em `weighted` e `swarm_weights`, revela a sacada central de buscar binariamente o tamanho da entropia via reamostragem limpa e encerra com um `FRNG.Driver` em processo isolado usando a `main` moderna do Zig, `std.Io` explícito, busca com passo dobrado/dividido e replay em dois números `(size, seed)`.

### Como Explicar para Humanos

Pense em testes aleatórios como dar um tanque de combustível a um piloto de crash-test: em vez de tentar editar cirurgicamente uma viagem de mil quilômetros para encurtar o acidente, dê metade do combustível (bytes de entropia no `FRNG`) e deixe-o dirigir rotas aleatórias novamente. Se existe um acidente possível com tanque menor, há muito menos viagens curtas do que longas, então tentativas frescas rapidamente tropeçam no menor acidente possível — e você só precisa de dois números (tamanho do tanque e seed) para reproduzi-lo para sempre.

### Como Operacionalizar em LLMs

Operacionalize este artigo ao projetar testes leves de simulação determinística ou minimizadores de contraexemplos para sistemas com estado (protocolos de consenso, engines de armazenamento, máquinas de estado, parsers): roteie toda escolha aleatória por uma única primitiva de stream finito de bytes (`bytes` -> `OutOfEntropy`), componha inteiros limitados sem viés e pesos de swarm aleatorizados de forma preguiçosa contra o estado vivo (não listas pré-geradas de ações), isole binários SUT que dão crash em asserções atrás de um driver externo alimentando entropia `(size, seed)` expandida por `DefaultPrng` via `stdin`, e minimize falhas por busca binária adaptativa de passo dobrado/dividido sobre o tamanho da entropia com seeds criptográficas novas em vez de shrinkers estruturais complexos.

## Princípios Centrais

- **O Tamanho da Entropia Finita Mede a Complexidade do Teste:** Extrair todas as escolhas aleatórias de um único slice pré-gerado de bytes que retorna `OutOfEntropy` transforma o comprimento em bytes em uma métrica universal de complexidade para qualquer gerador ou domínio.
- **Reamostragem Curta e Fresca Substitui Shrinkers Customizados:** Como espaços de entrada menores contêm exponencialmente menos estados, testar slices aleatórios novos em orçamentos menores de entropia encontra contraexemplos mínimos de forma confiável sem mutadores genéticos nem shrinkers específicos por tipo.
- **Gere Decisões de Forma Preguiçosa Contra o Estado Vivo:** Em vez de gerar antecipadamente uma lista fixa de ações, sorteie escolhas sob demanda durante a simulação para que cada passo consulte o estado atual do mundo (ex.: ignorando réplicas caídas) e encerre imediatamente em `OutOfEntropy`.
- **Isole Oráculos de Crash Imediato em Processo Filho:** Quando asserções abortam sem unwinding, envie a entropia por `stdin` a um executável SUT separado e trate código de saída `0` como sucesso e qualquer erro ou crash como falha minimizável.
- **Aleatorize Pesos de Swarm e Persista Apenas `(size, seed)`:** Elimine o ajuste manual de probabilidades sorteando os pesos das ações no início de cada execução (`swarm_weights`) e preserve a reprodutibilidade determinística guardando apenas dois inteiros: `size` da entropia e `seed` do PRNG.

---

## 1. O Gerador Finito de Números Aleatórios (`FRNG.zig`) e Primitivas Sem Viés

- **Seção original:** 256 Lines or Less: Test Case Minimization & FRNG
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/matklad-test-case-minimization#finite-entropy-prng-design

> **Em linguagem simples:** Em vez de encapsular um PRNG infinito, Matklad dedica ~40% de um orçamento de 256 linhas para construir um Gerador Finito de Números Aleatórios sobre um único slice pré-gerado de bytes (`[]const u8`), com uma única função base (`bytes`) e um único erro (`OutOfEntropy`), empilhando inteiros tipados em `comptime`, intervalos limitados sem viés e indexação de slices por cima.

### Teoria Completa e Raciocínio

Matklad apresenta o `FRNG.zig` como uma biblioteca de PBT "truque de salão" implementável em 256 linhas ou menos de uma só vez — intencionalmente "Gogol em vez de Hegel" (citando uma antiga piada soviética sobre Babel e Bebel), trocando a maquinaria pesada de daemons de PBT e fuzzers cliente-servidor por uma relação potência-peso extrema. A motivação é prática: num fim de semana implementando uma variação de algoritmo de consenso, escrever primeiro essa biblioteca de 256 linhas e depois o teste levou apenas algumas horas e revelou uma dúzia de erros triviais de código seguidos por uma falha algorítmica profunda na concepção do autor.

Toda a biblioteca vive em um único arquivo Zig (`FRNG.zig`), aproveitando o modelo de arquivo-como-struct do Zig (`const FRNG = @This();`). Ela possui um único campo de instância — `entropy: []const u8`, o buffer de bytes aleatórios pré-gerados — ao lado das declarações de nível de contêiner ("estáticas") `const Error` e `fn init`, definindo uma única condição de erro, `pub const Error = error{OutOfEntropy};`. Enquanto um PRNG tradicional usa um parâmetro de saída mutável como `fill(prng: *PRNG, bytes: []u8) void`, a natureza pré-gerada do `FRNG` permite que sua única função base `bytes(frng: *FRNG, size: usize) Error![]const u8` devolva diretamente um sub-slice sem cópia (`frng.entropy[0..size]`) e avance o cursor (`frng.entropy = frng.entropy[size..]`), falhando imediatamente com `error.OutOfEntropy` quando `frng.entropy.len < size`. Todos os demais helpers se apoiam em `bytes`.

O `comptime` do Zig mantém as primitivas enxutas e seguras em tipo. `array(frng, comptime size: usize)` fatia o slice em tempo de execução com um intervalo conhecido em compilação `(try frng.bytes(size))[0..size].*`, onde `[0..size]` converte o slice `[]const u8` de tamanho em runtime em um ponteiro para array `*const [size]u8` antes de desreferenciá-lo para um `[size]u8` fixo. `int(frng, Int: type)` é monomorfizado para qualquer inteiro sem sinal, afirma `@typeInfo(Int).int.signedness == .unsigned` e `builtin.cpu.arch.endian() == .little` em tempo de compilação, transforma `@sizeOf(Int)` em constante de compilação e aplica `@bitCast` sobre o array de bytes. Em vez de escrever conversão de endianness ou depender de flags laterais como `--cfg`, `int` importa o arquivo `builtin.zig` materializado pelo compilador (`@import("builtin")`, que expõe `pub const cpu: std.Target.Cpu` com constantes como `.arch = .aarch64` e `.model = &std.Target.aarch64.cpu.apple_m3`). `boolean` simplesmente testa `(try frng.int(u8)) & 1 == 1`, consumindo um byte inteiro e abrindo mão de 7 bits por booleano porque rastrear bits individuais dá trabalho demais.

Para inteiros limitados, o `FRNG` usa intervalos fechados (`int_inclusive(frng, Int, max)`), seguindo o princípio de "Random Numbers Included" para manter a API infalível e conveniente no ponto de chamada. Matklad destaca explicitamente o viés de módulo: fazer `frng.int(Int) % (max + 1)` distorce a uniformidade — com `Int = u8` e `max = 64 * 3` (192), os números em `0..64` ficam duas vezes mais prováveis que os de `64..(64 * 3)` porque o último quarto de `[0, 255]` cai por aliasing sobre o primeiro quarto. Para evitar tanto viés quanto overflow inteiro em `max + 1`, `int_inclusive` afirma `@typeInfo(Int).int.signedness == .unsigned` em `comptime` e começa com o atalho `if (max == std.math.maxInt(Int)) return try frng.int(Int);`. Caso contrário, define `less_than = max + 1`, calcula `m = std.math.mulWide(Int, x, less_than)` e `l: Int = @truncate(m)` e, quando `l < less_than`, calcula `var t = -%less_than` reduzido módulo `less_than` (`if (t >= less_than) { t -= less_than; if (t >= less_than) t %= less_than; }`) e faz amostragem por rejeição em `while (l < t)` com novos sorteios de `frng.int(Int)` antes de retornar `@intCast(m >> bits)`. Matklad alerta que a geração sem viés pode consumir quantidade arbitrária de bytes de entropia e admite explicitamente que não leu o post `bounded-rands.html` do PCG citado, tendo copiado e colado o código da biblioteca padrão do Zig ("Use at your own risk!"). Por fim, `range_inclusive(frng, Int, min, max)` soma `min` a `int_inclusive(Int, max - min)` após checar `min <= max`, e `index(frng, slice: anytype)` devolve um `usize` em `[0, slice.len - 1]` — evitando versões separadas `const`/`mut`, mantendo polimorfismo de `const` na chamada (`xs[try frng.index(xs)]`) e servindo para múltiplos arrays paralelos.

### Princípio e Regra

- **Stream Finito de Base Única com Helpers Compostos Sem Viés:** Construa sua camada de aleatoriedade de testes sobre um único consumidor finito de bytes (`bytes` retornando `OutOfEntropy`), mantenha cada helper sem viés e em intervalo fechado, e retorne índices em vez de ponteiros ao sortear elementos de slices. *(Canalizar todos os sorteios por um único cursor de slice torna o esgotamento de entropia exato e auditável, enquanto APIs sem viés, de intervalo fechado e por índice eliminam distorção estatística, panics de off-by-one e duplicação `const`/`mut`.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Implementou a biblioteca de PBT em <=256 linhas de uma só vez num fim de semana para testar uma variação de algoritmo de consenso; levou poucas horas para escrever biblioteca e teste, pegando uma dúzia de falhas triviais de código e depois uma falha algorítmica profunda.
- Descreve o design como "Gogol em vez de Hegel" (citando uma antiga piada soviética sobre Babel e Bebel), com uma das maiores relações potência-peso de sua caixa de ferramentas; ~40% do orçamento de linhas vai para as primitivas do FRNG.
- `FRNG.zig` usa o idioma arquivo-como-struct do Zig com um campo `entropy: []const u8`, erro único `error{OutOfEntropy}` e função base única `bytes(size)` devolvendo um slice direto em vez de parâmetro mutável `fill`.
- `int` valida tipo sem sinal e little-endian em `comptime` via `@import("builtin")` (`builtin.zig` materializado pelo compilador em vez de flags `--cfg`); `boolean` consome um byte inteiro (`& 1 == 1`) para evitar rastrear bits.
- `int_inclusive` usa intervalos fechados (citando Random Numbers Included), afirma `Int` sem sinal em `comptime`, ilustra viés de módulo com `Int = u8` e `max = 64 * 3` (tornando `0..64` duas vezes mais provável que `64..(64*3)`), evita overflow em `max + 1` retornando `try frng.int(Int)` quando `max == std.math.maxInt(Int)` e copia o laço de rejeição `mulWide`/`@truncate`/redução de `-%less_than` + `while (l < t)` da stdlib do Zig (alertando que pode consumir bytes arbitrários e admitindo que não leu o post `bounded-rands.html` do pcg-random: "Use at your own risk!").
- `index(slice: anytype)` exige `slice.len > 0` e devolve `usize`, evitando versões `const`/`mut` separadas e atendendo arrays paralelos.

**O que inferimos para engenharia:**
- Como o laço de rejeição de Lemire pode sortear mais de um inteiro em bytes azarados, dois testes com o mesmo número lógico de chamadas a `int_inclusive` podem consumir quantidades ligeiramente diferentes de bytes — o que não atrapalha a minimização porque o driver busca sobre o total de bytes fornecidos, não sobre a contagem de chamadas.
- Consumir 1 byte por `boolean` (e `u64` em `weighted` ou `u32` em `swarm_weights`) aumenta um pouco o tamanho bruto em bytes frente a streams empacotados em bits, mas mantém o alinhamento simples e deixa a busca binária rápida e previsível.

*O porte mínimo em Rust abaixo é uma criação original demonstrando que o design de função base única do `FRNG` de Matklad se traduz com clareza para qualquer linguagem de sistemas.*

### Exemplo Prático (Exemplo Criado para Ensino): Núcleo Portável do `FRNG` com Amostragem Sem Viés em Intervalo Fechado

- **Cenário:** Você está prototipando uma simulação com estado de Raft ou engine de armazenamento em Rust/Go/Zig e quer um consumidor finito de entropia com menos de 60 linhas e zero dependências antes de adotar um framework grande de PBT.
- **Implementação:** Encapsule `&[u8]` com uma única primitiva `bytes(n)` retornando `Result<&[u8], OutOfEntropy>`, derive inteiros sem sinal em little-endian, implemente o laço de rejeição de Lemire em `u64_inclusive(max)` e exponha `index(len)` retornando `usize`.

```text
pub struct OutOfEntropy;
pub struct Frng<'a> { entropy: &'a [u8] }

impl<'a> Frng<'a> {
    pub fn new(entropy: &'a [u8]) -> Self { Self { entropy } }
    pub fn bytes(&mut self, n: usize) -> Result<&'a [u8], OutOfEntropy> {
        if self.entropy.len() < n { return Err(OutOfEntropy); }
        let (head, tail) = self.entropy.split_at(n);
        self.entropy = tail;
        Ok(head)
    }
    pub fn u64(&mut self) -> Result<u64, OutOfEntropy> {
        Ok(u64::from_le_bytes(self.bytes(8)?.try_into().unwrap()))
    }
    pub fn u64_inclusive(&mut self, max: u64) -> Result<u64, OutOfEntropy> {
        if max == u64::MAX { return self.u64(); }
        let range = (max as u128) + 1;
        let mut m = (self.u64()? as u128) * range;
        let mut l = m as u64;
        if (l as u128) < range {
            let t = (range.wrapping_neg() as u64) % (range as u64);
            while l < t {
                m = (self.u64()? as u128) * range;
                l = m as u64;
            }
        }
        Ok((m >> 64) as u64)
    }
    pub fn index(&mut self, len: usize) -> Result<usize, OutOfEntropy> {
        assert!(len > 0);
        Ok(self.u64_inclusive((len - 1) as u64)? as usize)
    }
}
```

- **Resultado:** Todo helper de teste compartilha uma única fronteira de esgotamento, evita viés de módulo em intervalos arbitrários e garante alocação zero ao fatiar a entropia pré-gerada.

### Como Aplicar Passo a Passo

1. Represente a aleatoriedade do teste como um slice finito e imutável de bytes (`[]const u8`) com um único cursor `bytes(size)` retornando `OutOfEntropy` quando faltar entropia.
2. Derive inteiros sem sinal de largura fixa, `boolean`, `int_inclusive` em intervalo fechado (usando rejeição de Lemire, não `%`), `range_inclusive` e `index` estritamente sobre `bytes`.
3. Codifique premissas de plataforma (como little-endian) como asserções em tempo de compilação ou decodificadores explícitos (`from_le_bytes`) para evitar divergência silenciosa entre arquiteturas.
4. Retorne índices de slice (`usize`) em vez de ponteiros de elemento para manter polimorfismo de `const` e indexar arrays paralelos de forma uniforme.

- **Onde usar:** Simulações determinísticas, verificadores de protocolos/consenso, harnesses de fuzzing de parsers e qualquer teste baseado em propriedades DIY onde controlar e reduzir a complexidade da entrada importa.
- **Quando evitar:** Geração de chaves criptográficas, amostragem em produção que precisa de streams infinitos sem erro de esgotamento, ou cenários que exigem mutação guiada por gramática estrutural (ex.: gerar ASTs SQL sintaticamente válidos do zero).
- **Verificação:** Execute um teste unitário alimentando o `FRNG` com exatamente 8 bytes e confirme que `int(u64)` passa, um `bytes(1)` seguinte retorna `error.OutOfEntropy` e um teste de uniformidade em `int_inclusive(u8, 192)` não mostra pico de 2× em `0..64`.

### Trade-Offs

- **Consumo alinhado em bytes (`1 byte` por booleano) vs. stream de entropia empacotado em bits?** O alinhamento em bytes desperdiça 7 bits por booleano e deixa a contagem mínima de bytes ligeiramente maior, mas elimina estado de offset de bit e casos de borda, mantendo o `FRNG` trivial de auditar dentro das 256 linhas.
- **Amostragem por rejeição de Lemire sem viés vs. módulo simples `% (max + 1)`?** O operador módulo ocupa uma linha mas enviesa resultados menores em até 2× (distorcendo probabilidades de ações e escolha de réplicas), enquanto o laço de Lemire adiciona ~20 linhas e consumo variável de bytes mantendo cobertura uniforme.

### Erros Comuns e Anti-Padrões

- Usar `rng.int(u8) % (max + 1)` para escolhas limitadas no teste e subexplorar silenciosamente variantes superiores de enums ou IDs de réplicas.
- Misturar chamadas a um PRNG global implícito junto com o `FRNG` dentro do SUT, quebrando o determinismo por `(size, seed)` e destruindo a minimização de contraexemplos.

### Conexões no Cérebro

- **[confirms] philosophy-design** (modules-should-be-deep): Confirma o princípio de módulos profundos de Ousterhout: um único campo `entropy: []const u8` e a função base `bytes` escondem amostragem por rejeição sem viés e controle de esgotamento atrás de uma interface mínima.
- **[confirms] philosophy-design** (define-errors-out-of-existence): `int_inclusive` em intervalo fechado (Random Numbers Included) define erros de intervalo vazio fora de existência na fronteira da API.

---

## 2. Simulação Dependente de Estado, Despacho `weighted` em Comptime e Swarm Weights

- **Seção original:** Simulation & Stepping And Running
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/matklad-test-case-minimization#stateful-simulation-and-swarm-weights

> **Em linguagem simples:** Em vez de pré-gerar uma lista estática de comandos, a simulação roda em loop até `OutOfEntropy`, escolhendo cada próxima ação sob demanda contra o estado vivo do mundo com seleção `weighted` via reflexão em `comptime` e `swarm_weights` aleatorizados a cada execução.

### Teoria Completa e Raciocínio

Depois de gastar ~40% do orçamento de 256 linhas em um "gerador de números aleatórios pior, que pode falhar com `OutOfEntropy` a qualquer momento", Matklad o coloca para dirigir um simulador de consenso com estado. A filosofia de teste é direta: escreva o Sistema Sob Teste (SUT) para disparar asserções e dar crash sempre que qualquer invariante interna for violada, alimente-o com entradas aleatórias que cubram o espaço de estados e trate execuções sobreviventes como limpas. Uma struct `World` guarda `*FRNG`, um slice de instâncias `Replica` e `ActionWeights`, expondo operações como `simulate_request` (escolhendo uma réplica via `frng.index(world.replicas)` e um payload `u64`) e um método central `step` despachando ações como `.request = 10`, `.message = 20` e `.crash = 1`.

Para tornar o despacho ponderado ergonômico sem declarar enums repetitivos, o `FRNG` adiciona `weighted(frng: *FRNG, weights: anytype) Error!std.meta.FieldEnum(@TypeOf(weights))`. Usando duck-typing em tempo de compilação (`anytype`), cada struct anônima de pesos monomorfiza uma função especializada. `std.meta.FieldEnum(@TypeOf(weights))` é uma função em nível de tipo que converte qualquer struct (ex.: `struct { foo: bool, bar: u32, baz: []const u8 }`) em um enum correspondente (`enum { foo, bar, baz }`). Dentro de `weighted`, `comptime std.meta.fieldNames` e `inline for` somam os pesos em `total: u32` (afirmando `total > 0`), sorteiam `pick = try frng.int_inclusive(u64, total - 1)` e, em um segundo `inline for`, percorrem os campos com `@field` (que Matklad compara ao `getattr`/`setattr` do Python, restrito a nomes conhecidos em `comptime`), subtraindo `pick -= weight` até `pick < weight` e retornando `@field(std.meta.FieldEnum(@TypeOf(weights)), field)`. Como dica prática de Zig, o autor recomenda estudar `std.meta` e `std.enums` na biblioteca padrão para dominar reflexão rapidamente.

Ajustar manualmente pesos fixos (`.crash` deve ser `1` ou `10`?) é sabidamente frágil porque um único perfil de probabilidades deixa regimes raros inexplorados (ex.: tempestades de quedas vs. reordenação intensa de mensagens). Matklad resolve isso com um helper de 6 linhas, `swarm_weights(frng: *FRNG, Weights: type) Error!Weights`, referenciando Swarm Testing Data Structures: no início de cada teste dentro de `World.init`, ele percorre `std.meta.fieldNames(Weights)` em tempo de compilação e atribui a cada ação um peso aleatório em `[1, 100]` (`range_inclusive(u32, 1, 100)`). Assim, cada execução explora um regime comportamental distinto sem calibração manual.

A função externa `run_test(gpa: Allocator, frng: *FRNG) !void` revela duas sutilezas essenciais. Primeira, a semântica de "inocente até que se prove o contrário": se a entropia fornecida for tão pequena que o próprio `World.init` esbarra em `error.OutOfEntropy` (mesmo sorteando `swarm_weights`), `run_test` apenas retorna sucesso; de forma análoga, o laço `while (true)` encerra limpo quando `world.step()` retorna `error.OutOfEntropy`, enquanto qualquer inconsistência interna derruba o processo via falha de asserção. (Matklad comenta que gostaria que o Zig tivesse sintaxe como `catch (error.OutOfEntropy) return;` em vez de blocos `catch |err| switch (err)` verbosos para descartar um único erro.) Segunda, note o que não existe: o teste nunca monta uma lista completa de ações antecipadamente. Como as escolhas são sorteadas sob demanda passo a passo, cada iteração usa livremente o estado atual de `World` para montar o menu de opções válidas — por exemplo, considerando apenas réplicas que não estão caídas ao enviar uma mensagem.

### Princípio e Regra

- **Decisões Online Conscientes do Estado + Regimes Aleatorizados por Swarm:** Construa menus de ações válidas de forma preguiçosa a partir do estado vivo da simulação a cada passo, aleatorize os pesos das ações por execução via swarm testing e trate `OutOfEntropy` como parada limpa sem falha. *(Listas pré-geradas de ações quebram sempre que a validade depende de transições anteriores (como nós caídos), e pesos fixos cegam os testes para regimes extremos de falha que pesos de swarm expõem automaticamente.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- ~40% do orçamento de 256 linhas vai para o FRNG; os testes alimentam entradas aleatórias em um sistema programado para dar crash diante de qualquer inconsistência interna.
- O exemplo de consenso usa `World { frng: *FRNG, replicas: []Replica, weights: ActionWeights }`, `simulate_request` e `step` sorteando ações ponderadas (exemplo inicial `.request = 10, .message = 20, .crash = 1`).
- `weighted` aceita `weights: anytype`, retorna `std.meta.FieldEnum(@TypeOf(weights))`, usa `std.meta.fieldNames`, `inline for`, `@field` (análogo a `getattr`/`setattr` do Python em `comptime`) e soma em `total: u32` (`assert(total > 0)`), sorteando `int_inclusive(u64, total - 1)`.
- Dica: estude `std.meta` e `std.enums` na biblioteca padrão do Zig para aprender reflexão rapidamente.
- `swarm_weights` aleatoriza cada campo de `Weights` com `range_inclusive(u32, 1, 100)` no início do teste (referenciando Swarm Testing Data Structures).
- "Inocente até que se prove o contrário": `OutOfEntropy` em `World.init` ou `world.step()` encerra limpo como sucesso; expressa desejo por sintaxe de captura única `catch (error.OutOfEntropy) return;` no Zig; destaca menus de escolha online dependentes de estado (ex.: considerar apenas réplicas vivas ao enviar mensagem) em vez de listas pré-geradas.

**O que inferimos para engenharia:**
- Sortear `swarm_weights` em `[1, 100]` garante que toda ação permaneça habilitada com peso relativo mínimo; já no Swarm Testing clássico (em que desabilitar certas ações com peso `0` expõe bugs mascarados por ações de recuperação), permitir chance de `0` mantendo ao menos uma ação positiva pode revelar ainda mais casos de borda.
- Note que `swarm_weights` consome `4 * num_fields` bytes antes mesmo do passo 1; em orçamentos muito apertados (ex.: 16 bytes), um `World` com mais de 4 campos `u32` de peso retornará `OutOfEntropy` ainda em `World.init` até a busca binária subir `size` acima desse custo inicial.

*O loop de passo filtrado por estado abaixo é uma criação original mostrando como menus online evitam comandos inválidos enquanto respeitam paradas limpas por `OutOfEntropy`.*

### Exemplo Prático (Exemplo Criado para Ensino): Loop de Passo de Consenso Filtrado por Estado com Swarm Weights

- **Cenário:** Você está simulando uma máquina de estado replicada de 5 nós em que réplicas caídas não podem enviar mensagens e apenas pacotes em trânsito podem ser entregues ou descartados.
- **Implementação:** Sorteie `ActionWeights` uma vez em `World.init` com `swarm_weights`, monte dinamicamente a lista de réplicas vivas elegíveis dentro de cada `step`, verifique invariantes globais de segurança (ex.: nenhum par de líderes confirmou valores distintos no mesmo índice) via `assert` e saia limpo em `OutOfEntropy`.

```text
fn step(world: *World) FRNG.Error!void {
    const action = try world.frng.weighted(world.weights);
    switch (action) {
        .client_request => {
            const alive = world.collect_alive_replicas(); // Live state menu!
            if (alive.len == 0) return;
            const target = alive[try world.frng.index(alive)];
            const payload = try world.frng.int(u64);
            world.submit_request(target, payload);
        },
        .deliver_msg => {
            if (world.network.len == 0) return;
            const idx = try world.frng.index(world.network);
            world.deliver_packet(idx);
        },
        .crash_or_restart => {
            const r = try world.frng.index(world.replicas);
            world.toggle_crash(r);
        },
    }
    world.assert_safety_invariants(); // Crashes process on split-brain!
}
```

- **Resultado:** Cada transição simulada é válida no estado atual, os pesos de swarm exploram tanto cargas calmas quanto tempestades de queda automaticamente e qualquer split-brain aborta na hora como crash minimizável.

### Como Aplicar Passo a Passo

1. Escreva asserções explícitas de invariantes dentro do SUT/simulação (ex.: linearizabilidade, correspondência de logs, conservação de saldos) para que violações abortem alto em vez de derivarem em silêncio.
2. Substitua probabilidades manuais de ação por uma struct `swarm_weights` sorteada uma única vez durante `World.init` via `FRNG`.
3. Sorteie os alvos de cada passo a partir do estado vivo (ex.: apenas nós ativos ou filas não vazias) em vez de pré-gerar um vetor estático de ações.
4. Capture apenas `error.OutOfEntropy` nas fronteiras de `init` e do loop `step` para retornar sucesso, propagando erros inesperados e deixando falhas de asserção abortarem.

- **Onde usar:** Protocolos distribuídos com estado, bancos de dados, escalonadores, estruturas de dados lock-free e máquinas de estado multiator em que as ações válidas dependem fortemente de transições anteriores.
- **Quando evitar:** Funções puras sem estado (ex.: ida e volta de serializador/desserializador) sem estado mutável ou menu de ações — embora o `FRNG` sozinho ainda sirva para gerar entradas estruturadas.
- **Verificação:** Plante um bug deliberado de uma linha em uma invariante (ex.: permitir que um nó caído vote duas vezes) e confirme que `run_test` dispara a asserção em segundos, retornando saída limpa `0` quando o bug é corrigido e a entropia acaba.

### Trade-Offs

- **Pesos aleatorizados de swarm (`[1, 100]`) vs. pesos fixos calibrados manualmente?** Pesos de swarm eliminam achismo e exploram regimes extremos automaticamente, ao custo de gastar alguns bytes extras de entropia no `World.init` e rodar ocasionalmente regimes de pouco avanço (ex.: 99% quedas, 1% requisições).
- **Escolhas online dependentes de estado vs. fita pré-gerada de ações?** Escolhas online mantêm 100% dos passos gerados válidos e concisos sem reparo complexo de validade, enquanto uma fita pré-gerada permite shrinkers clássicos de corte de sequência ao custo de passos inválidos ou no-ops quando o estado muda.

### Erros Comuns e Anti-Padrões

- Engolir todos os erros (e não apenas `error.OutOfEntropy`) dentro de `run_test`, mascarando silenciosamente bugs reais de execução ou falhas de alocação como testes aprovados.
- Fixar um único vetor de pesos "realista" (como `crash = 1, message = 1000`) e nunca testar tempestades de partição ou recuperação após quedas em série.

### Conexões no Cérebro

- **[updates] pragmatic-programmer** (pragmatic-paranoia): Estende 'Programas Mortos Não Mentem' e contratos por asserção ao transformar crashes no oráculo exato que guia a exploração aleatória automatizada.
- **[confirms] philosophy-design** (general-purpose-modules): `weighted` e `swarm_weights` em `comptime` permanecem totalmente genéricos via `std.meta.FieldEnum` sem acoplar tipos específicos de consenso.

---

## 3. Tamanho da Entropia Como Métrica Universal de Complexidade e Minimização por Reamostragem

- **Seção original:** Binary Search the Answer
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/matklad-test-case-minimization#entropy-size-complexity-and-resampling

> **Em linguagem simples:** Como menos bytes de entropia forçam qualquer simulação guiada por `FRNG` a terminar mais cedo, é possível fazer busca binária pelo menor número de bytes que ainda falha — e, surpreendentemente, gerar slices aleatórios novos e menores vence mutadores genéticos complexos porque espaços de entrada menores facilitam tropeçar em contraexemplos curtos.

### Teoria Completa e Raciocínio

Esta seção curta entrega a sacada conceitual que explica por que Matklad escreveu um PRNG finito próprio em vez de usar um PRNG pronto de prateleira. Num teste guiado por `FRNG`, o comprimento do slice de entropia define diretamente a complexidade do caso de teste: menos bytes aleatórios significam menos decisões sorteadas e uma saída mais cedo do laço de passos da simulação. Fundamentalmente, essa propriedade é 100% agnóstica ao domínio. Ela não vale apenas para sistemas distribuídos — se você consegue escrever código aleatório para gerar qualquer entrada (grafos, ASTs, transações, escalonamentos), ganha automaticamente uma métrica universal de complexidade apenas medindo quantos bytes aleatórios foram consumidos na construção.

Considere o cenário concreto dado por Matklad: um slice de entropia de 16 KiB faz um cluster simulado entrar em split-brain no milionésimo passo. Depurar um rastro de um milhão de passos é penoso, então a pergunta óbvia é se metade da entropia — apenas 8 KiB — já basta para derrubar o cluster. Se 8 KiB não derrubarem, tenta-se 12 KiB; se 8 KiB derrubarem, corta-se novamente para 4 KiB. Você pode literalmente fazer busca binária pela quantidade mínima de entropia capaz de disparar a falha, transformando um erro monolítico de um milhão de passos em um contraexemplo minúsculo e legível sem escrever nenhuma regra de shrinking específica do domínio.

Então chega o que Matklad chama de "a parte hilária". A intuição sugere que minimizar a entropia exigiria partir exatamente do slice de 16 KiB que falhou e aplicar mutações de algoritmo genético, delta debugging ou shrinking sofisticado de byte-stream para preservar o bug enquanto encurta o buffer. Na prática, uma abordagem absurdamente mais simples funciona muito bem: descartar os bytes que falharam e simplesmente gerar slices aleatórios novos e menores em cada tamanho candidato! A intuição estatística é cristalina: se você tropeçou aleatoriamente em uma falha num tamanho grande, e existe um exemplo menor que também falha, há muito menos exemplos pequenos do que grandes — logo, tropeçar aleatoriamente em um contraexemplo falho fica na verdade mais fácil conforme `size` diminui.

### Princípio e Regra

- **Minimize Fazendo Busca Binária no Orçamento de Entropia com Amostras Frescas:** Antes de investir em shrinkers estruturais ou mutadores evolucionários, faça busca binária pelo menor comprimento de bytes do `FRNG` usando seeds aleatórias novas em cada tamanho candidato. *(Orçamentos menores de entropia reduzem o espaço combinatório de estados exponencialmente, fazendo com que amostragem aleatória limpa encontre contraexemplos mínimos de forma barata e sem nenhum conhecimento de domínio no minimizador.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A quantidade de entropia no `FRNG` define a complexidade do teste: menos bytes aleatórios encerram o laço de passos mais cedo, entregando minimização de casos de teste praticamente de graça.
- Exemplo concreto: um slice de 16 KiB faz o cluster entrar em split-brain no milionésimo passo -> testar 8 KiB -> se 8 KiB não derrubarem, testar 12 KiB.
- Funciona para qualquer teste (não só sistemas distribuídos): meça a complexidade de qualquer entrada gerada aleatoriamente pela quantidade de bytes aleatórios consumidos em sua construção.
- "A parte hilária": em vez de mutar um slice falho com algoritmos genéticos, gerar slices novos e menores funciona na prática porque existem muito menos exemplos pequenos, tornando mais fácil tropeçar em um caso menor que falha conforme `size` cai.

**O que inferimos para engenharia:**
- A minimização por reamostragem fresca brilha quando o bug possui um contraexemplo pequeno razoavelmente acessível (comum em falhas algorítmicas e invariantes de máquinas de estado), mas tem um ponto cego claro: bugs 'agulha no palheiro' protegidos por valores mágicos (ex.: bater um hash de 64 bits ou ramo 1-em-10^7) não serão redescobertos em `attempts = 100` tentativas limpas e continuam precisando de fuzzing guiado por cobertura (AFL/libFuzzer) ou shrinking preservador de trilha (Hypothesis).
- Uma ressalva sutil: como a minimização por `FRNG` encolhe *bytes de entropia* sem fixar qual bug disparou, reduzir de 16 KiB para 48 B pode encontrar um bug *diferente* e mais fácil primeiro — o que na prática ajuda (corrija os bugs rasos antes e rode a busca de novo para minimizar os mais profundos).

*O esboço probabilístico abaixo é uma criação original ilustrando por que a reamostragem limpa funciona em contraexemplos pequenos densos e quando migrar para fuzzing guiado por cobertura.*

### Exemplo Prático (Exemplo Criado para Ensino): Encolhendo um Split-Brain de 16 KiB via Bissecção do Tamanho de Entropia

- **Cenário:** Seu simulador de consenso entra em split-brain de dois líderes em um rastro aleatório de 16 KiB com milhares de entradas de log e pacotes de rede, e você precisa de um reprodutor de 4 passos que caiba no quadro branco.
- **Implementação:** Não escreva um podador customizado sobre o log de RPCs. Rode sondas limpas ao longo dos orçamentos de entropia em busca binária (16 KiB -> 8 KiB -> 4 KiB -> ... -> 44 B), parando no menor orçamento em bytes onde ao menos 1 de 100 seeds novas ainda viola a invariante de líder único.

```text
Initial failure discovered: size=16384 B (~4,000 steps, unreadable trace)
Binary search with fresh random seeds (attempts=100 per size):
  size= 8192 B -> fail (seed=0x8a1f...)  [cut space in half]
  size= 4096 B -> fail (seed=0x3c91...)
  ...
  size=  128 B -> fail (seed=0x91e2...)  [~12 steps]
  size=   64 B -> fail (seed=0x44ab...)  [~5 steps]
  size=   32 B -> pass (100/100 passed)  [below minimum threshold!]
  size=   48 B -> fail (seed=0x7f02...)  [4 steps: init -> req -> partition -> split-brain]
  size=   40 B -> pass (100/100 passed)
Result: Minimal counterexample = (size=44..48 B, seed=0x7f02...) — zero shrinker code written.
```

- **Resultado:** Um bug de sistemas distribuídos de um milhão de passos encolhe para uma sequência mínima de 4 passos em segundos, permitindo enxergar a falha algorítmica diretamente no log reproduzido.

### Como Aplicar Passo a Passo

1. Audite seu gerador para garantir que estruturas de teste maiores/mais profundas consumam estritamente mais bytes do `FRNG` (monotonicidade entre tamanho da entropia e complexidade do cenário).
2. Comece a minimização buscando o tamanho da entropia com seeds aleatórias novas (`attempts = 100`) antes de escrever qualquer lógica de shrinking customizada.
3. Se a minimização colapsar em um bug raso diferente, corrija o bug raso primeiro (ou filtre por assinatura de falha/código de saída) e rode a busca novamente.
4. Se um bug só ocorrer em tamanhos grandes e nunca reaparecer em fatias menores dentro de `attempts`, aumente `attempts` ou migre para fuzzing guiado por cobertura / shrinking estrutural.

- **Onde usar:** Bugs algorítmicos/de protocolo, violações de invariantes em máquinas de estado, corrupção de estruturas de dados e prototipagem inicial onde reduzir contraexemplos rápido acelera a iteração de design.
- **Quando evitar:** Bugs de parsing com constantes mágicas/criptográficas ou caminhos de probabilidade ultrabaixa (`p < 1e-6`) em que reamostragem aleatória não consegue atingir a falha em 100–1.000 tentativas.
- **Verificação:** Confirme que cortar o orçamento de entropia pela metade reduz consistentemente a média de passos simulados e que um bug plantado de 3 passos minimiza até cerca de ~2× de seu orçamento mínimo teórico em bytes.

### Trade-Offs

- **Reamostragem aleatória fresca vs. mutar/encolher o slice exato que falhou?** Reamostragem fresca exige ~0 linhas de mutação e funciona com qualquer gerador online com estado, enquanto shrinking preservador de trilha (Hypothesis/Conjecture) lida com falhas raras de valor mágico e também encolhe valores sorteados individuais (ex.: payload `9847291` -> `0`) além do comprimento.
- **Minimizar qualquer crash vs. minimizar uma assinatura específica de asserção?** Minimizar qualquer saída diferente de zero mantém o driver 100% agnóstico ao SUT e descasca bugs rasos primeiro; filtrar por tag específica de panic adiciona encanamento extra, mas permite isolar um bug profundo mesmo com bugs rasos ainda abertos.

### Erros Comuns e Anti-Padrões

- Gastar dias escrevendo shrinkers customizados de AST/rastro num protótipo antes de testar se uma busca binária de 50 linhas no tamanho da entropia já encolhe seus bugs para 5 passos.
- Consumir cabeçalhos fixos gigantes de entropia (ex.: pré-gerar 4 KiB de tabelas aleatórias não usadas no setup) que inflam o tamanho mínimo possível em bytes e mascaram a complexidade real.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (the-basic-tools): Incorpora a depuração pragmática: fazer bissecção sistemática até o menor contraexemplo reproduzível antes de ler milhares de linhas de logs.
- **[confirms] philosophy-design** (decide-what-matters): Separa complexidade essencial (encontrar um contraexemplo pequeno) de complexidade acidental (álgebras de shrinking por tipo e mutadores genéticos).

---

## 4. Isolamento de Crash em Processo Separado, `std.Io` Explícito e Replay por Dois Números `(size, seed)`

- **Seção original:** The Searcher (Process Isolation, Juicy Main, Driver, run_once & run_multiple)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/matklad-test-case-minimization#process-isolated-driver-and-seed-replay

> **Em linguagem simples:** Como asserções disparadas abortam sem unwinding no Zig, Matklad separa o SUT em um executável filho que lê entropia pelo `stdin`, conduzido por um `FRNG.Driver` externo que expande qualquer par `(size, seed)` via `DefaultPrng`, detecta qualquer saída diferente de zero ou crash e sonda `attempts` seeds criptográficas novas por tamanho.

### Teoria Completa e Raciocínio

Rodar o minimizador no mesmo processo do Sistema Sob Teste esbarra imediatamente em uma barreira de linguagens de sistemas: no Zig não existe stack unwinding quando uma asserção falha — uma asserção disparada aborta o processo inteiro na hora. Matklad transforma essa restrição em uma fronteira arquitetural limpa movendo o harness de busca para um processo driver separado e compilando cada alvo de teste como um executável próprio cuja `main` lê bytes brutos de entropia do `stdin` até EOF (`std.Io.File.stdin().reader(io, &.{}).interface.allocRemaining(gpa, .unlimited)`), envolve-os em `FRNG.init(entropy)`, inicializa `World` (saindo limpo em `OutOfEntropy`) e chama `world.run()`.

A `main` do SUT ilustra a nova "juicy main" do Zig: `pub fn main(init: std.process.Init) !void`, que injeta o alocador padrão (`init.gpa`), argumentos de linha de comando e uma instância padrão de `std.Io` (`init.io`). Como Matklad observa, o Zig atual rejeita capacidades globais implícitas de I/O, exigindo passar explicitamente uma instância de `std.Io` em toda chamada de sistema — aqui, para ler `stdin` no SUT e, no driver, para subir processos filhos e obter aleatoriedade do sistema operacional.

Do lado do harness, `FRNG.Driver` guarda apenas três campos — `io: std.Io`, `sut: []const u8` (caminho do executável SUT) e `buffer: []u8` (buffer reutilizável pré-alocado para entropia) — além de `const log = std.log`. Ponto crucial: o driver nunca salva blobs brutos de entropia em disco. Como a busca só se importa com o tamanho da entropia, `run_once` expande deterministicamente uma seed `u64` dentro de `driver.buffer[0..options.size]` usando `std.Random.DefaultPrng.init(options.seed)` e `rng.random().bytes(entropy)`. Assim, qualquer execução — de 16 bytes ou de 4 MiB — é 100% reproduzível a partir de apenas dois números: `size: u32` e `seed: u64`.

`run_once` inicia o processo filho com `.stdin = .pipe` e `.stderr = if (options.quiet) .ignore else .inherit`, envia o slice exato de `entropy` via `writeStreamingAll`, fecha o `stdin` do filho (sinalizando EOF / fim da entropia ao SUT), aguarda o término e verifica `success(term)` (`term == .exited and term.exited == 0`). Qualquer código de saída diferente de zero, erro explícito ou aborto por sinal/asserção mapeia direto para `.fail`. Acima de `run_once`, `run_multiple(options: { size: u32, attempts: u32 })` lida com a impossibilidade de provar ausência de falhas em tempo finito: executa `options.attempts` vezes, sorteia aleatoriedade criptográfica não determinística para cada seed `u64` via `driver.io.random(@ptrCast(&seed))`, chama `run_once` com `quiet = true` para não poluir o stderr durante a busca e interrompe imediatamente retornando `.{ .fail = seed }` na primeira falha ou `.pass` se todas as tentativas passarem.

### Princípio e Regra

- **Pipe de Entropia Fora de Processo com Replay Determinístico em Dois Inteiros:** Execute alvos de teste com crash-por-asserção como processos filhos separados alimentados via `stdin` por uma expansão determinística de `(size, seed)` e gere as sementes da busca via aleatoriedade criptográfica do SO. *(O isolamento de processo do SO absorve abortos rígidos, segfaults e vazamentos de memória sem nenhuma maquinaria de unwinding, enquanto a compressão `(size, seed)` transforma reprodutores de megabytes em dois inteiros copiáveis em um ticket.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Como não existe unwinding no Zig quando uma asserção dispara e derruba o programa, o driver de busca roda em processo separado e o binário de teste lê a entropia pelo `stdin`.
- O SUT usa a `main(init: std.process.Init) !void` moderna do Zig que fornece `gpa`, `io` e argumentos; o Zig atual evita I/O global implícito e exige passar uma instância explícita de `std.Io` em syscalls.
- `FRNG.Driver` armazena `io: std.Io`, `sut: []const u8`, `buffer: []u8` e `log = std.log`; expande uma seed `u64` em `buffer[0..size]` usando `std.Random.DefaultPrng.init(options.seed)`, de modo que apenas dois números (`size`, `seed`) reproduzem qualquer execução.
- `run_once` inicia `sut` com `.stdin = .pipe`, `.stderr = if (options.quiet) .ignore else .inherit`, grava a entropia via `writeStreamingAll`, fecha o `stdin` do filho para sinalizar o fim da entropia, aguarda o fim e trata `term == .exited and term.exited == 0` como `.pass` (reconhecendo erros explícitos e crashes como `.fail`).
- `run_multiple` tenta `attempts` vezes usando seeds `u64` criptográficas não determinísticas de `driver.io.random(@ptrCast(&seed))` com `quiet = true`, retornando `.{ .fail = seed }` na primeira falha ou `.pass`.

**O que inferimos para engenharia:**
- Um risco prático de pipe para proteger em produção: se o SUT der crash *cedo* (após ler poucos bytes) enquanto o driver ainda escreve um buffer de vários megabytes em `child.stdin`, `writeStreamingAll` pode falhar com `BrokenPipe` (`EPIPE`) antes de chegar ao `child.wait` — portanto drivers endurecidos devem capturar `error.BrokenPipe` na escrita do `stdin` e seguir para `child.wait` para classificar o crash como `.fail` em vez de derrubar o driver de busca!
- De forma semelhante, se um bug causar laço infinito no SUT (sem consumir novos bytes do `FRNG`), adicionar um timeout por execução em `run_once` impede que `child.wait` trave a busca inteira para sempre.
- Como os detalhes de `std.Random.DefaultPrng` podem mudar entre versões maiores da biblioteca padrão, fixar um algoritmo nomeado (ex.: `Xoshiro256` ou `SplitMix64`) torna testes de regressão salvos com `(size, seed)` duráveis entre atualizações de toolchain.

*O helper de pipe endurecido abaixo é uma criação original adaptando `run_once` de Matklad para tratar `BrokenPipe` em crashes precoces do SUT sem abortar o driver.*

### Exemplo Prático (Exemplo Criado para Ensino): Envio de Entropia Seguro Contra `BrokenPipe` em Drivers Fora de Processo

- **Cenário:** Seu SUT dá crash durante `World.init` após consumir 24 bytes, enquanto o driver tenta enviar um slice de 2 MiB por um buffer de pipe do SO de 64 KiB.
- **Implementação:** Trate `BrokenPipe` durante `stdin.writeStreamingAll` como truncamento não fatal de escrita, feche o `stdin` normalmente e aguarde o status de saída do filho para registrar crashes precoces como `.fail` em vez de encerrar o driver.

```text
// Hardened run_once stdin write (pseudocode adapted from FRNG.Driver):
child.stdin.?.writeStreamingAll(driver.io, entropy) catch |err| switch (err) {
    error.BrokenPipe => {}, // Child exited or crashed before reading full buffer
    else => return err,
};
child.stdin.?.close(driver.io);
child.stdin = null;

const term = try child.wait(driver.io);
return if (term == .exited and term.exited == 0) .pass else .fail;
```

- **Resultado:** Sondas com buffers grandes nunca derrubam o driver quando o SUT aborta cedo, garantindo busca binária suave a partir de tamanhos de vários megabytes.

### Como Aplicar Passo a Passo

1. Compile seu harness de teste aleatório como um binário mínimo independente que lê toda a entropia do `stdin` até EOF e retorna `0` apenas em término limpo por `OutOfEntropy`.
2. Expanda `(size, seed)` dentro do driver usando um PRNG determinístico fixado para não precisar armazenar nem trafegar arquivos brutos de entropia em artefatos de CI.
3. Suprima o `stderr` do filho (`quiet = true`) durante os laços de busca em `run_multiple` e herde `stderr` (`quiet = false`) no `.replay` de seed única para manter stack traces limpos e imediatos.
4. Trate `BrokenPipe` ao escrever no `stdin` do filho e adicione timeout opcional por processo filho se o SUT puder entrar em livelock sem consumir entropia.

- **Onde usar:** Linguagens de sistemas sem unwinding (Zig, C, C++, Rust com `panic = "abort"`), código nativo sob ASan/UBSan ou qualquer harness onde isolar corrupção de memória e abortos por execução é obrigatório.
- **Quando evitar:** Micro-simulações que levam <10 microssegundos por execução onde o overhead de `fork`/`exec` do SO (~0,3–2 ms por filho) domina o tempo total e captura de panic in-process ou workers persistentes são necessários para alta vazão.
- **Verificação:** Verifique que executar `.replay` duas vezes com o exato mesmo `(size, seed)` imprime o mesmo stack trace de asserção, e confirme que um `assert(false)` logo no byte 1 não derruba o driver.

### Trade-Offs

- **Subir um processo filho novo por tentativa vs. unwinding in-process ou worker persistente?** Subir processo por tentativa garante espaço de endereçamento limpo, funciona sem unwinding e captura segfaults/OOMs sem esforço, ao custo de latência na casa de milissegundos por tentativa.
- **Guardar o par `(size, seed)` vs. salvar o arquivo bruto de bytes de entropia?** Guardar `(size, seed)` é compacto (dois inteiros) e fácil de registrar em logs, enquanto salvar bytes brutos sobrevive a mudanças na implementação do PRNG entre versões do compilador/stdlib.

### Erros Comuns e Anti-Padrões

- Semear `run_multiple` a partir de um relógio de baixa resolução (`timestamp_sec`) em vez de `io.random`, gerando seeds idênticas repetidas em tentativas rápidas no mesmo segundo.
- Esquecer de fechar o `stdin` do filho após gravar a entropia, travando o SUT em deadlock eterno no `allocRemaining` esperando EOF.

### Conexões no Cérebro

- **[updates] legacy-code** (sensing-and-separation): Ilustra entropia via `stdin` e injeção explícita de `std.Io` do Zig como costuras limpas de separação que isolam código sujeito a crash sem alterar a lógica interna.
- **[confirms] pragmatic-programmer** (bend-or-break): O desacoplamento pela fronteira de processo via stdin/exit-code permite que qualquer executável participe do minimizador independentemente de estado interno ou runtime.

---

## 5. Busca de Entropia com Passo Dobrado/Dividido, CLI em Dois Modos e Fronteiras de Escopo

- **Seção original:** The Searcher (search, Driver.main & Closing)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/matklad-test-case-minimization#adaptive-step-search-and-replay-workflow

> **Em linguagem simples:** Como o menor tamanho de entropia que falha é desconhecido de início, `Driver.search` sobe exponencialmente (`size = 16`, `step = 16`, dobrando a cada sucesso) até o primeiro crash e depois desce refinando ao dividir `step` pela metade nas transições passa/falha — entregando um par mínimo `(size, seed)` pronto para `.replay` com zero conhecimento do SUT no buscador.

### Teoria Completa e Raciocínio

Uma busca binária tradicional supõe que você já conhece um limite superior falho `[lo, hi]`. Em testes aleatórios, você não sabe previamente se um bug dispara em 32 bytes ou 512 KiB, e começar em 4 MiB desperdiça tempo rodando simulações gigantes se o bug já ocorre em 48 bytes. Matklad resolve isso com um laço adaptativo de expansão exponencial + bissecção em `Driver.search(options: { attempts: u32 = 100 })`, limitado superiormente por `driver.buffer.len` (padrão `size_max = 4 * 1024 * 1024`, ou seja, 4 MiB) e protegido por um contador de segurança `for (0..1024) |_|` que aciona `@panic("safety counter")` se nunca convergir.

O laço inicializa `pass = true`, `size = 16` e `step = 16`, e encerra quando `step == 0` (ou quando `size > driver.buffer.len`). A cada iteração, calcula `size_next = if (pass) size + step else size -| step` (usando a subtração saturada `-|` do Zig para nunca sofrer underflow abaixo de zero), chama `run_multiple` por `options.attempts` sondas, registra `pass: size={}` ou `fail: size={} seed={}` e atualiza `found_size`/`found_seed` sempre que encontra falha. A transição de estado é notavelmente concisa: (1) se `pass and pass_next` (ainda passando na subida), dobra `step *= 2` para cobrir ordens de grandeza logaritmicamente; (2) se `!pass and !pass_next` (ainda falhando na descida), mantém `step` constante para recuar rápido; (3) em qualquer reversão de direção (`pass != pass_next`, seja passa->falha ou falha->passa), divide `step /= 2` para refinar a fronteira. Ponto-chave: `size` e `pass` só são atualizados quando `if (pass or !pass_next)` — ou seja, ao partir de um tamanho falho confirmado (`!pass`), uma sonda que passa em um `size_next` menor *não* sobrescreve `size`, mantendo a busca ancorada no menor tamanho falho confirmado enquanto reduz `step` pela metade para tentar cortes menos agressivos.

`Driver.main` empacota o fluxo inteiro em uma tagged union `operation` com dois modos limpos: `.search { attempts = 100, size_max = 4 * 1024 * 1024 }` (aloca um único buffer de `size_max` uma só vez, executa `driver.search` e imprime `ok` ou `minimized size={} seed={}`) e `.replay { size, seed }` (aloca apenas `size` bytes, chama `run_once` com `quiet = false` para o stack trace da asserção e diagnósticos do SUT saírem direto no `stderr`, e registra o resultado). Na prática, o fluxo são dois passos: rodar `.search` para caçar e encolher qualquer bug até seu `(size, seed)` mínimo, e depois colar esses dois números no `.replay` enquanto depura e corrige o código.

Encerrando o artigo, Matklad é franco sobre a modéstia visual da demonstração: sistemas interessantes para testar assim costumam ultrapassar 256 linhas de implementação, por isso o texto indica um exemplo complementar mais verboso e publica o gist completo de 256 linhas do `FRNG.zig` (`https://gist.github.com/matklad/343d13547c8bfe9af310e2ca2fbfe109`). A lição duradoura de sistemas independe de linguagem: se o seu sistema pode falhar sob entradas aleatórias, você consegue buscar sistematicamente o menor contraexemplo no espaço de entradas sem adicionar uma única linha de conhecimento do domínio ao buscador.

### Princípio e Regra

- **Descoberta Exponencial, Descida com Passo Dividido e Zero Acoplamento ao Domínio:** Busque escalas desconhecidas de contraexemplos dobrando `step` enquanto passa, dividindo `step` pela metade nas inversões passa/falha e ancorando `size` na menor falha confirmada até `step == 0`. *(A expansão exponencial alcança bugs na escala de megabytes em ~18 sondas sem penalizar bugs minúsculos, e ancorar nas falhas confirmadas impede que ruído probabilístico perca o melhor contraexemplo já encontrado.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- `search` usa padrão `attempts = 100`, adota `driver.buffer.len` como limite superior, inicializa `pass = true`, `size = 16`, `step = 16` e itera no máximo `1024` vezes (`@panic("safety counter")`).
- Calcula `size_next = if (pass) size + step else size -| step`, dobra `step` em `pass and pass_next`, mantém `step` em `!pass and !pass_next`, divide `step` por 2 em `pass != pass_next` e só atualiza `size`/`pass` quando `pass or !pass_next`.
- Registra `pass: size={}` e `fail: size={} seed={}` a cada iteração e retorna o menor `{ size, seed }` falho (ou `.pass` se nenhum falhar).
- `Driver.main` suporta dois modos via tagged union: `.replay { size, seed }` (executando `run_once` com `quiet = false`) e `.search { attempts = 100, size_max = 4 * 1024 * 1024 }` (registrando `ok` ou `minimized size={} seed={}`).
- Conclui que SUTs interessantes normalmente passam de 256 linhas, que a minimização sistemática não adiciona nenhum conhecimento do sistema ao buscador e fornece o gist completo em `https://gist.github.com/matklad/343d13547c8bfe9af310e2ca2fbfe109`.

**O que inferimos para engenharia:**
- Detalhe sutil no código de `search` do artigo (linhas 472–475): a guarda checa `if (size > driver.buffer.len) break;` em vez de `if (size_next > driver.buffer.len) break;` — se `size_next` ultrapassar `driver.buffer.len` enquanto `size` ainda está dentro, `run_multiple` dispara `assert(options.size <= driver.buffer.len)`! Fazer `if (size_next > driver.buffer.len)` (ou limitar `size_next` ao tamanho do buffer) evita panic de limite quando nenhum bug existe até `size_max`.
- Segunda nuance de borda: quando um sistema saudável chega perto de `size_max` sem falhar, testar o teto exato `size_max` uma vez antes de encerrar garante cobertura do limite máximo em vez de pular de ~2,1 MiB direto para fora de 4 MiB.
- Ao transformar um `(size, seed)` minimizado em teste permanente de regressão no CI, garanta que o PRNG continue fixado ou salve o slice minimizado de `size` bytes (muitas vezes <100 bytes!) como fixture versionada no repositório.

*O trecho de busca protegido abaixo é um refinamento original corrigindo a checagem de borda `size_next > driver.buffer.len` e testando o teto `size_max` antes de encerrar.*

### Exemplo Prático (Exemplo Criado para Ensino): Laço Adaptativo de Busca de Entropia Seguro nos Limites

- **Cenário:** Você executa `Driver.search` contra um SUT sem bugs com `size_max = 4 MiB`, onde dobrar `step` salta de `size = 2.097.152` (`step = 2.097.152`) para `size_next = 4.194.304` e depois `8.388.608`.
- **Implementação:** Verifique `size_next > driver.buffer.len` antes de invocar `run_multiple` (e opcionalmente teste uma vez o teto `driver.buffer.len` se `size < driver.buffer.len`), preservando exatamente a transição de dobra/metade e a âncora `pass or !pass_next` de Matklad.

```text
var pass: bool = true;
var size: u32 = 16;
var step: u32 = 16;
for (0..1024) |_| {
    if (step == 0) break;
    const raw_next: u64 = if (pass) @as(u64, size) + step else size -| step;
    if (raw_next > driver.buffer.len) {
        if (size == driver.buffer.len) break;
        step = @intCast(driver.buffer.len - size); // Probe exact size_max once
        continue;
    }
    const size_next: u32 = @intCast(raw_next);
    const outcome = try driver.run_multiple(.{ .size = size_next, .attempts = options.attempts });
    const pass_next = (outcome == .pass);
    if (outcome == .fail) { found_size = size_next; found_seed = outcome.fail; }

    if (pass and pass_next) step *= 2
    else if (!pass and !pass_next) {} // keep step downward
    else step /= 2;

    if (pass or !pass_next) { size = size_next; pass = pass_next; }
} else @panic("safety counter");
```

- **Resultado:** Suítes sem falhas encerram limpas em `size_max` sem disparar asserção fora dos limites, enquanto suítes com falhas convergem suavemente para o menor `(size, seed)` reproduzível.

### Como Aplicar Passo a Passo

1. Exponha dois subcomandos simétricos no CLI/driver: `search` (com `attempts` e `size_max` configuráveis) e `replay <size> <seed>` com diagnósticos completos no `stderr`.
2. Implemente o laço adaptativo que dobra no sucesso, divide na inversão e ancora com `if (pass or !pass_next)`, protegido por um contador rígido de segurança (`1024`).
3. Proteja `size_next <= driver.buffer.len` (usando aritmética alargada para evitar overflow de `u32` em `size + step`) antes de chamar `run_multiple`.
4. Após corrigir um bug encontrado por `minimized size=X seed=Y`, rode `.replay` de novo para validar a correção e persista `(size, seed)` ou o slice bruto de `X` bytes como teste unitário rápido de regressão.

- **Onde usar:** Loop interno de depuração local do desenvolvedor, jobs noturnos de fuzzing/simulação no CI e pipelines de reprodução pós-incidente para serviços com estado.
- **Quando evitar:** SUTs não determinísticos (que leem relógio de parede, threads do SO ou hash maps sem seed fixa) onde `.replay` não reproduz a mesma execução a partir de `(size, seed)` — corrija o determinismo primeiro.
- **Verificação:** Execute `search` tanto contra um SUT sem falhas (confirmando saída limpa `ok` em `size_max` sem estourar o buffer) quanto contra um SUT com bug (confirmando que `minimized size=S seed=K` reproduz 10/10 vezes via `replay S K`).

### Trade-Offs

- **`attempts` mais alto por tamanho (ex.: 500) vs. padrão `attempts = 100`?** `attempts` mais alto encolhe melhor falhas de probabilidade menor e evita falsos sucessos na descida, mas multiplica linearmente o tempo total de busca (~5× mais lento por passo).
- **`FRNG.zig` DIY de 256 linhas vs. framework pronto de PBT/fuzzing (Hypothesis, proptest, libFuzzer)?** A biblioteca de 256 linhas tem zero dependências, fica pronta de uma só vez e separa com clareza complexidade essencial vs. acidental; frameworks completos adicionam feedback de cobertura, persistência de corpus e shrinking de valores (reduzir números para 0, não só contagem de bytes) quando os bugs são raros ou muito protegidos.

### Erros Comuns e Anti-Padrões

- Atualizar `size = size_next` incondicionalmente em uma sonda de descida que passou, fazendo o buscador perder a fronteira da menor falha confirmada.
- Assumir que uma única execução `ok` com `attempts = 100` prova ausência de bugs, em vez de apenas limitar a probabilidade de falha sob entropia finita.

### Conexões no Cérebro

- **[confirms] philosophy-design** (pull-complexity-downwards): Puxa o estado da busca, criação de processos, expansão do PRNG e troca de modo de replay para dentro de `FRNG.Driver`, deixando o autor do teste focado apenas no `World` e nas asserções.
- **[confirms] pragmatic-programmer** (pragmatic-projects): Reforça testes automatizados implacáveis com artefatos rápidos e reproduzíveis (`size`, `seed`) que transformam falhas distribuídas intermitentes em checagens determinísticas.

---

## Diagramas e Modelos Visuais

### Figure 1 (Synthesized Architecture) — Arquitetura de Pipe de Entropia em Processo Isolado (`FRNG.Driver` <-> SUT) e Replay em Dois Números

- **O que mostra:** Como o `FRNG.Driver` externo expande `(size, seed)` em um buffer finito de entropia via `DefaultPrng`, envia-o pelo `stdin` a um processo filho SUT conduzido por `FRNG` e converte códigos de saída/crashes em sinais `.pass`/`.fail` para busca ou `.replay`.
- **Como ler:** Leia da esquerda para a direita: o Driver escolhe `(size, seed)` (`io.random` criptográfico em `.search`, argumentos fixos em `.replay`), preenche `buffer[0..size]`, envia os bytes ao SUT filho e fecha `stdin` (EOF). No SUT, `World` sorteia decisões online até `OutOfEntropy` (saída 0 -> `.pass`) ou até uma asserção de invariante abortar o filho (não-zero/sinal -> `.fail`).
- **Insight central:** Nenhum unwinding e nenhum conhecimento de domínio do SUT são necessários no driver: o EOF no `stdin` define a complexidade do teste, saída `0` define sobrevivência e dois inteiros `(size, seed)` garantem replay determinístico eterno.

```text
+---------------------------------------------+          stdin pipe (EOF = end of entropy)
|             FRNG.Driver PROCESS             |================================================+
|  Mode: .search (attempts=100, max=4 MiB)    |                                                |
|     or .replay (size: u32, seed: u64)       |                                                v
|                                             |     +----------------------------------------------+
|  1. seed <- io.random() [or fixed replay]   |     |           SUT CHILD PROCESS (main)           |
|  2. DefaultPrng(seed).bytes(buf[0..size])   |     |  1. entropy = stdin.allocRemaining()         |
|  3. spawn(sut, stdin=.pipe, stderr=quiet?)  |     |  2. frng = FRNG.init(entropy)                |
|  4. writeStreamingAll(entropy) + close()    |     |  3. World.init(swarm_weights) -> step() loop |
|  5. wait(child):                            |     |     - OutOfEntropy -> clean return (exit 0)  |
|       exited == 0  --> .pass                |<====|     - Assertion fail / crash -> abort (!= 0) |
|       else / crash --> .fail (size, seed)   |     +----------------------------------------------+
+---------------------------------------------+          exit status / crash signal
```

### Figure 2 (Synthesized Algorithm Flow) — Trajetória da Minimização Adaptativa por Tamanho de Entropia (Dobra e Metade)

- **O que mostra:** A trajetória em duas fases de `Driver.search`: expansão exponencial para cima (`step *= 2` em sucessos consecutivos a partir de `size=16, step=16`) para descobrir a primeira escala de falha, seguida por refinamento ancorado para baixo (`step /= 2` nas inversões passa/falha, mantendo `size` fixado na menor falha confirmada).
- **Como ler:** Acompanhe o eixo vertical de tamanho da esquerda para a direita nas iterações: `P` indica que todas as 100 tentativas passaram (`pass_next=true`), `F` indica que ao menos uma seed nova deu crash (`pass_next=false`). Note que após a primeira falha, sondas aprovadas abaixo da fronteira nunca deslocam o `size` ancorado; apenas dividem `step` pela metade até `step == 0` devolver o `(size, seed)` mínimo.
- **Insight central:** Combinar dobra exponencial do passo com redução ancorada pela metade encontra escalas desconhecidas de bugs em tempo logarítmico de 16 B até 4 MiB e fecha no contraexemplo mínimo em nível de bytes em poucas dezenas de iterações.

```text
Entropy Size (bytes)
  ^   PHASE 1: Exponential Ramp (pass & pass_next => step *= 2)
  |
 16K|                      [F] First crash found! (pass->fail: step /= 2, anchor size)
  |                       /   \
  |                      /     [F] Still fails downward (!pass & !pass_next: keep step)
  |                     /       \
 128|              [P] /         [P] Too small -> keep anchored size, step /= 2
  |               /               \
  64|          [P]                 [F] Smaller confirmed fail! (anchor=48 B, step /= 2)
  |           /                     \
  32|      [P]                       [P] -> step /= 2 ... until step == 0
  16|  [P]                                  ==> REPORT: minimized size=48 seed=0x7f02...
  +-----------------------------------------------------------------------------> Iteration
       16   32   64  ...  16K   8K  ...  48 B  (Fresh cryptographic seeds every probe!)
```

## Shrinkers Estruturais de PBT vs. Fuzzers Guiados por Cobertura vs. Minimizador FRNG de 256 Linhas

| Dimensão | PBT Estrutural (QuickCheck / proptest) | Fuzzer Guiado por Cobertura (AFL / libFuzzer) | Minimizador FRNG de 256 Linhas (Matklad) |
| --- | --- | --- | --- |
| Pegada de implementação | Biblioteca grande + traits `Arbitrary` e `Shrink` por tipo | Instrumentação de compilador + motor mutador + daemon de corpus | <= 256 LOC em arquivo único (`FRNG.zig`), zero dependências externas |
| Simulações dependentes de estado | Desconfortável: listas pré-geradas quebram quando o estado muda | Possível via consumidor de bytes (`FuzzedDataProvider`), exige mutação | Nativo: escolhas online consultam diretamente o estado vivo de `World` |
| Mecanismo de minimização | Redução estrutural por tipo + encolhimento de valores para 0 | Deleção/mutação em nível de bytes minimizando o tamanho da entrada | Busca binária adaptativa no tamanho da entropia com seeds aleatórias novas |
| Classe de falha ideal | Modelos de dados e invariantes algébricas exigindo valores mínimos (ex.: `0`) | Bugs profundos de parser/protocolo protegidos por valores mágicos ou ramos raros | Consenso, máquinas de estado e bugs algorítmicos com contraexemplos pequenos acessíveis |
| Artefato de reprodução | Struct encolhida serializada ou seed do framework | Arquivo bruto minimizado de bytes do corpus em disco | Dois inteiros (`size: u32`, `seed: u64`) reproduzidos via `DefaultPrng` |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[CONFIRMS] philosophy-design#modules-should-be-deep** (2026-04-20): Confirma o ideal de módulos profundos de Ousterhout com um exemplo concreto de 2026: `FRNG.zig` concentra amostragem limitada sem viés, despacho ponderado de swarm em `comptime`, isolamento de crash fora de processo, busca binária adaptativa no tamanho da entropia e replay `(size, seed)` atrás de um campo (`entropy: []const u8`) e uma função base (`bytes`) em <=256 linhas.
- **[UPDATES] philosophy-design#define-errors-out-of-existence** (2026-04-20): Demonstra os dois lados do design deliberado de erros: `int_inclusive` usa intervalos fechados para definir erros de limite inválido fora de existência na chamada, enquanto tornar `OutOfEntropy` o único erro explícito no `FRNG` transforma o esgotamento de recursos no mecanismo exato de controle de fluxo que limita a complexidade do teste.
- **[UPDATES] pragmatic-programmer#pragmatic-paranoia** (2026-04-20): Estende o Cap. 4 de PRAG ('Programas Mortos Não Mentem' e contratos por asserção) de checagens defensivas passivas para caça e minimização ativa de bugs: programar um sistema com estado para abortar em toda quebra de invariante permite que um driver externo de 256 linhas encolha falhas distribuídas de um milhão de passos em reprodutores mínimos de dois inteiros `(size, seed)`.
- **[UPDATES] legacy-code#sensing-and-separation** (2026-04-20): Atualiza os princípios de sensoriamento e separação de Feathers para código moderno de sistemas sem unwinding (Zig): passar capacidades explícitas de `std.Io` e injetar entropia finita pelo `stdin` cria uma costura de processo limpa que viabiliza detecção de crashes e replay determinístico sem frameworks invasivos de mock.
