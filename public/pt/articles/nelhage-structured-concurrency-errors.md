# ART-41 · Do tratamento de erros à concorrência estruturada

> Como fazer uma única pergunta prática — para onde deve ir um erro não tratado em uma tarefa concorrente? — deriva inevitavelmente árvores de tarefas, cancelamento e concorrência estruturada, e por que isso compensa desde o Dia 0 de desenvolvimento.

- **Autor / Organização:** Nelson Elhage · Nelson Elhage
- **Publicado em:** 2026-03-23
- **Trilha:** Prática de Engenharia
- **Fonte Original:** https://blog.nelhage.com/post/concurrent-error-handling/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/nelhage-structured-concurrency-errors
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 13/14 extracted (1 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Programas single-threaded contam com um modelo universal e maduro de erros — propagar pilha acima enquanto desenrolam frames para limpar recursos —, mas programas concorrentes não têm um único chamador nem uma única pilha. Todo padrão ingênuo falha feio: manter o processo vivo (threads em Python/Java) deixa estados meio mortos não testados e código de saída 0 enganoso; derrubar o processo inteiro (Go/Rust/C++) deixa um panic trivial em segundo plano matar um daemon crítico; e futures não aguardadas (`asyncio.Task`) engolem exceções em silêncio e geram deadlocks inexplicáveis.
- **Público-alvo:** Engenheiros de backend, sistemas e plataforma escrevendo serviços concorrentes ou CLIs em Python, Go, Rust, Java ou C++, além de líderes técnicos investigando por que bases assíncronas ou multithreaded parecem frágeis para depurar até mesmo em protótipos iniciais.
- **Argumento central:** Concorrência estruturada não é elegância acadêmica abstrata — é a solução lógica e mínima para o tratamento de erros concorrentes. Assim que você exige que toda tarefa criada tenha um pai léxico que aguarde seus erros, surgem imediatamente deadlocks e vazamentos de recursos em tarefas irmãs, a menos que você adicione cancelamento recíproco na árvore de tarefas. Essa tríade exata — tempos de vida pai-filho delimitados por escopo, cancelamento automático de irmãos e pai em caso de erro e espera garantida de limpeza antes de relançar o erro — é a concorrência estruturada (`asyncio.TaskGroup`, nurseries do Trio, `errgroup` em Go), e seu maior ganho imediato é transformar travamentos silenciosos em stack traces rápidos e depuráveis no dia a dia de desenvolvimento.
- **Progressão:** Elhage parte do consenso single-threaded de desenrolamento de pilha, demonstra por que os dois padrões dominantes de falha concorrente falham (com uma demo de threading no Python 3.11 e um incidente real de goroutine de monitoramento em Go), examina os handles `Task` aguardáveis do `asyncio` e sua falha de engolir erros em silêncio, deriva um context manager `TaskLauncher` com escopo, expõe os dois problemas gêmeos de deadlocks (um travamento em 4 jobs com `asyncio.Event`) e vazamentos de recursos irmãos, aceita a dura necessidade de cancelamento para montar uma árvore de 4 passos com cancelamento, revela que essa estrutura é a Concorrência Estruturada (2016, Trio/njs, `TaskGroup` do Python 3.11, `errgroup` em Go) e encerra reenquadrando o tratamento de erros como multiplicador de experiência de desenvolvimento desde o Dia 0.

### Como Explicar para Humanos

Pense no tratamento de erros single-threaded como uma cadeia de comando: quando alguém derruba uma caixa, o supervisor fica sabendo na hora e cada estação no caminho limpa sua bancada. Threads sem estrutura quebram essa cadeia — ou o funcionário some em silêncio enquanto o turno termina dizendo 'tudo certo', ou um tropeço no almoxarifado evacua a fábrica inteira. A concorrência estruturada restaura a cadeia de comando para times concorrentes: toda tarefa pertence a um bloco supervisor e, se qualquer uma falhar, o supervisor apita imediatamente para todos os irmãos pararem, limparem o que estavam fazendo e saírem antes de escalar o erro para cima.

### Como Operacionalizar em LLMs

Operacionalize este artigo sempre que escrever, revisar ou depurar código concorrente: proíba disparar tarefas em segundo plano sem dono (`threading.Thread(...).start()`, `asyncio.create_task` não aguardado, `go func()` solto) sem um escopo de vida envolvente; imponha primitivas de concorrência estruturada (`asyncio.TaskGroup` no Python 3.11+, nurseries do Trio, `errgroup.WithContext` em Go) para que qualquer erro em um filho ou no pai cancele todos os irmãos, permita limpeza normal (`finally`/`defer`/context managers) via propagação de cancelamento, aguarde a saída de todos os filhos antes de sair do escopo e relance os erros ao chamador; nunca acumule erros concorrentes até o fim de todo o job quando visibilidade rápida de falhas importar.

## Princípios Centrais

- **Toda Tarefa Concorrente Deve Pertencer a um Pai Léxico:** Imponha a invariante de que quem cria uma tarefa concorrente é responsável por aguardar sua conclusão e receber seus erros escapados dentro de um escopo léxico delimitado.
- **Aguardar Sem Cancelamento Troca Vazamentos por Deadlocks:** Apenas aguardar tarefas filhas na saída do escopo falha sempre que o pai bloqueia esperando trabalho de um filho morto ou espera indefinidamente por irmãos; resposta rápida a erros e limpeza de recursos exigem cancelamento recíproco.
- **Roteie o Cancelamento pelos Mecanismos Padrão de Limpeza:** Faça o cancelamento emergir em pontos cooperativos ou verificados bem definidos (ex.: `await` com `CancelledError`, `Context` em Go) para que os idiomas existentes de limpeza (`finally`, context managers, `drop` ou `defer`) funcionem automaticamente.
- **Tratamento Estruturado de Erros É Ferramenta do Dia 0, Não Só Robustez de Produção:** Adotar concorrência estruturada acelera imediatamente a prototipação inicial ao transformar erros bobos de digitação e lógica em stack traces rápidos e visíveis, em vez de travamentos silenciosos ou despejos tardios no fim do pipeline.

---

## 1. Do Desenrolamento de Pilha Single-Threaded aos Dois Padrões Quebrados de Falhas Concorrentes

- **Seção original:** Introduction & Unhandled errors
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/nelhage-structured-concurrency-errors#single-threaded-unwinding-to-unhandled-concurrent-errors

> **Em linguagem simples:** Linguagens single-threaded convergiram para uma regra limpa: subir o erro pela pilha de chamadas enquanto desenrolam cada frame para limpar recursos. Quando o programa roda múltiplas tarefas concorrentes sem uma pilha compartilhada, os dois padrões óbvios falham: deixar o processo continuar esconde bugs atrás de saídas enganosas com código 0 e deadlocks, enquanto derrubar o processo inteiro deixa um bug trivial de monitoramento derrubar um daemon crítico.

### Teoria Completa e Raciocínio

Na programação single-threaded, a indústria convergiu para um único padrão unificador de tratamento de erros apesar de sintaxes muito distintas: quando ocorre um erro, ele sobe pela pilha de chamadas até encontrar um frame preparado para tratá-lo, desenrolando os frames intermediários em ordem para que cada um limpe seus recursos. Isso descreve exceções explícitas com RAII, blocos `finally` e context managers em Python (C++, Python, Java), retornos explícitos em Rust (`Result`, operador `?` e `drop` no unwind), o `if err != nil { return err }` combinado com `defer` em Go, e até o padrão `goto error` em C moderno amplamente usado no kernel Linux. Essa convergência não era óbvia — abordagens anteriores ou majoritariamente abandonadas incluíam restarts em Lisp, `longjmp` em C (uma primitiva bem mais de baixo nível que pode ser usada para ajudar a implementar exceções e unwinding, mas por si só admite uma grande variedade de outros padrões), traps como sinais UNIX e a famigerada cláusula `on error` do Visual Basic — e o próprio unwinding pressupõe a invenção e popularização da pilha de chamadas estruturada.

Elhage delimita o problema na concorrência lógica, e não no paralelismo de hardware, definindo 'tarefa' (`task`) como uma sequência linear separada de execução que pode ser intercalada no tempo com qualquer número de outras sequências semelhantes (usando Python nos exemplos porque a linguagem suporta tanto threads quanto assincronia cooperativa). Quando um erro não tratado escapa de uma tarefa em um programa concorrente, não há uma pilha única até o ponto de entrada. Os runtimes das linguagens se dividem basicamente em dois padrões: (1) imprimir o erro, encerrar apenas aquela thread e continuar até o fim da thread principal ou das threads não-daemon (Java, Python); ou (2) imprimir o erro e derrubar imediatamente o processo inteiro (Go, Rust, C++).

Um script mínimo em Python 3.11.0 (`exception_thread.py`) expõe a falha da opção (1): `main()` inicia `threading.Thread(target=background_thread).start()`, dorme 5 segundos (`time.sleep(5)`) e imprime `All done, exiting!`, enquanto `background_thread()` lança `ValueError("oops")` imediatamente. Embora o traceback apareça na hora, o programa continua rodando pelos 5 segundos completos (`0.03s user`, `0.02s system`, `0% cpu`, `5.124 total`), imprime `All done, exiting!` e termina com código de saída `$? = 0`. Seguir executando após a morte de uma tarefa coloca o sistema em um estado quase certamente nunca testado nem previsto, com alto risco de deadlock caso outras tarefas dependam daquele trabalho — e, no desenvolvimento local, erros triviais de programação (erros de digitação, erros simples de lógica e outros deslizes locais) mantêm o processo vivo, exigindo reinício manual enquanto o output de outras tarefas enterra a exceção no scrollback.

A opção (2) — derrubar o processo inteiro — é igualmente insatisfatória por ser uma marreta pesada demais. Elhage relata ter participado da resposta a incidentes graves de produção cuja causa imediata foi um panic não tratado em uma goroutine de monitoramento em segundo plano derrubando um daemon crítico, cenário em que o time preferiria muito mais manter o trabalho principal operando sem interrupção. Nem 'ignorar a tarefa morta e tocar o barco' nem 'explodir o processo inteiro globalmente' respeita a fronteira real de escopo do trabalho concorrente.

### Princípio e Regra

- **Rejeite Tanto a Continuação Silenciosa Quanto o Aborte Global Sem Escopo:** Nunca dependa do comportamento padrão de falha de threads ou goroutines cruas como política de erros; roteie falhas de tarefas para uma fronteira proprietária explícita que decida entre isolar, recuperar ou escalar. *(A continuação silenciosa cria processos zumbis não testados e falsos códigos de saída zero, enquanto crashes globais sem escopo transformam panics de tarefas auxiliares em quedas totais de serviço.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O unwinding single-threaded abrange C++/Python/Java (exceções + RAII/`finally`/context managers), Rust (`Result`, `?`, `drop`), Go (`if err != nil { return err }`, `defer`) e C moderno (`goto error`, ex.: kernel Linux).
- Alternativas majoritariamente abandonadas citadas: restarts em Lisp, `longjmp` em C (nota 1: primitiva de baixo nível que pode ajudar a implementar exceções e unwinding, mas por si só admite uma grande variedade de padrões alternativos), sinais UNIX (mecanismos de trap) e a cláusula `on error` do Visual Basic; o unwinding também dependeu da invenção da pilha estruturada.
- O foco é concorrência lógica, não paralelismo de hardware; 'task' designa uma sequência linear separada de execução que pode ser intercalada no tempo com qualquer número de outras sequências semelhantes (nota 2); Python é usado por suportar tanto threads quanto assincronia cooperativa (nota 3).
- Dois padrões dominantes para erro não tratado: encerrar a thread e continuar (Java, Python) vs. encerrar imediatamente o programa inteiro (Go, Rust, C++).
- Em `exception_thread.py` (Python 3.11.0), `background_thread` lança `ValueError("oops")`, `main()` dorme 5s (`0.03s user`, `0.02s system`, `0% cpu`, `5.124 total`), imprime `All done, exiting!` e encerra com `$? = 0`.
- Elhage respondeu pessoalmente a incidentes graves causados por um panic não tratado em uma goroutine de monitoramento em segundo plano derrubando um daemon crítico, quando manter o trabalho principal ativo teria sido muito melhor.
- Deixar o programa continuar coloca-o em estado quase certamente nunca testado (arriscando deadlocks) e atrapalha o desenvolvimento (erros de digitação e erros simples de lógica mantêm o programa rodando, exigindo reinício manual enquanto a exceção se perde no scrollback).

**O que inferimos para engenharia:**
- O incidente da goroutine de monitoramento em Go mostra que propagação de erros e isolamento de falhas são complementares: é preciso uma fronteira supervisora estruturada tanto para propagar falhas críticas para cima quanto para capturar e conter explicitamente falhas de telemetria antes que cheguem à raiz do processo.
- Retornar código de saída `0` após uma exceção em thread de fundo é especialmente perigoso em pipelines de CI e scripts batch, que marcam jobs quebrados como verdes e promovem saídas corrompidas em silêncio.

*O exemplo abaixo de contenção de monitoramento em Go é uma criação original contrastando um crash global por panic sem escopo com uma fronteira explícita de contenção de falhas.*

### Exemplo Prático (Exemplo Criado para Ensino): Fronteira Explícita de Falha entre Monitor em Segundo Plano e Daemon Crítico

- **Cenário:** Um daemon de rede em Go inicia uma goroutine de exportação de métricas em segundo plano. Um bug de ponteiro nulo na formatação de métricas dispara um panic durante um pico de tráfego.
- **Implementação:** Em vez de deixar um `go exportMetrics()` cru derrubar o processo inteiro (ou sumir em silêncio em Python), execute o monitor sob um wrapper supervisionado que converte panics em erros estruturados reportados à fronteira supervisora — que decide explicitamente logar, incrementar métrica de saúde e reiniciar com backoff sem matar o loop principal.

```text
// Unscoped Go default: one bug in monitoring kills the whole daemon
// go exportMetrics(ctx) // <- unhandled panic crashes entire process!

// Explicit boundary: convert panic -> error & contain non-critical subsystem
func runIsolatedMonitor(ctx context.Context, onFailure func(error)) {
    defer func() {
        if r := recover(); r != nil {
            onFailure(fmt.Errorf("monitor panic (contained): %v", r))
        }
    }()
    if err := exportMetrics(ctx); err != nil && ctx.Err() == nil {
        onFailure(err)
    }
}
```

- **Resultado:** O atendimento crítico de requisições permanece online durante bugs de telemetria enquanto o erro é exposto de forma explícita pela política supervisora em vez de ser engolido em silêncio.

### Como Aplicar Passo a Passo

1. Audite o código atual buscando spawns crus em segundo plano (`threading.Thread(...).start()`, `go func()` solto, `Thread` destacada em Java) que dependam da semântica padrão da linguagem.
2. Classifique o raio de impacto de cada tarefa concorrente: a falha dela deve abortar a operação envolvente ou trata-se de um subsistema auxiliar explicitamente isolado (como telemetria opcional)?
3. Verifique se CLIs e jobs batch propagam qualquer falha de tarefa crítica em segundo plano para um código de saída diferente de zero.
4. Em Go/Rust/C++, envolva tarefas auxiliares não críticas em uma fronteira explícita de panic-para-erro para que reportem ao supervisor em vez de derrubar daemons críticos.

- **Onde usar:** Qualquer aplicação multithreaded ou multi-goroutine, CLI, daemon ou worker batch onde tarefas em segundo plano rodam ao lado da lógica principal.
- **Quando evitar:** Scripts puramente single-threaded sem tarefas concorrentes, onde o unwinding padrão da pilha já garante propagação e limpeza.
- **Verificação:** Injete uma exceção ou panic sintético em uma tarefa de segundo plano num teste de integração e confirme que a fronteira proprietária esperada captura ou escala a falha imediatamente — nunca saindo com código `0` em falha crítica nem derrubando um daemon crítico por falha em monitor isolado.

### Trade-Offs

- **Continuar o processo na queda de uma thread (Java/Python) vs. derrubar o processo inteiro (Go/Rust/C++)?** Continuar preserva trabalho não relacionado ao custo de estados zumbis não testados, deadlocks silenciosos, falsos exit-0 e depuração sofrida; derrubar garante falha barulhenta ao custo de transformar bugs auxiliares (como panic em goroutine de monitoramento) em incidentes graves. Nenhum substitui propriedade explícita por escopo.
- **Unwinding implícito de pilha vs. encanamento explícito de retorno de erro?** Exceções (`try`/`finally`), `Result`/`?` em Rust, `err`/`defer` em Go e `goto error` em C variam em ergonomia no código single-threaded, mas todos dependem da mesma premissa estrutural — uma pilha chamador-chamado — que se rompe igualmente quando a concorrência divide a execução em tarefas independentes.

### Erros Comuns e Anti-Padrões

- Disparar workers fire-and-forget com `threading.Thread(...).start()` em Python/Java e confiar no código de saída `0` como prova de que o trabalho em segundo plano funcionou.
- Lançar goroutines auxiliares sem recuperação (métricas, logs, health checks) dentro de um daemon crítico em Go onde um ponteiro nulo derruba todo o serviço em produção.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Reforça o princípio 'Quebre Cedo' de PRAG: deixar o programa mancar em um estado corrompido e não testado após uma falha em segundo plano causa danos piores do que expor o erro de forma limpa em uma fronteira definida.
- **[extends] philosophy-design** (define-errors-out-of-existence): Estende a lente de tratamento de erros de Ousterhout para a concorrência: antes de espalhar try/catch ad-hoc por todo lado, corrija o modelo estrutural de execução para que falhas de tarefas não sumam em silêncio.

---

## 2. De Handles `asyncio.Task` Aguardáveis até Escopos Pai-Filho Obrigatórios

- **Seção original:** Where do I deliver the error? & What if we always waited on tasks?
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/nelhage-structured-concurrency-errors#task-handles-and-scoped-task-hierarchies

> **Em linguagem simples:** O `asyncio` do Python tenta uma 'terceira via' flexível: cada tarefa é um objeto que você pode aguardar para receber a exceção dela. Isso só funciona se você lembrar de aguardar toda tarefa — esquecer transforma exceções em travamentos silenciosos e misteriosos. Transformar a criação de tarefas em um context manager assíncrono (`TaskLauncher`) impõe a regra 'quem cria uma tarefa precisa aguardar por ela', restaurando uma hierarquia pai-filho onde erros sobem como em uma pilha de chamadas.

### Teoria Completa e Raciocínio

No código single-threaded, o destino de um erro não tratado é óbvio: 'o chamador'. No código concorrente, tarefas disparadas não retornam a um chamador, criando a pergunta de roteamento: para onde entregar um erro que escapou? O `asyncio` do Python oferece uma 'terceira via' sem opinião fixa, distinta tanto de continuar executando quanto de derrubar o processo inteiro: cada tarefa concorrente é representada por um objeto `Task` de primeira classe que pode ser aguardado como um evento, lock ou socket. Aguardar uma `Task` bloqueia até ela terminar e reentrega qualquer exceção lançada dentro dela diretamente a quem a aguarda.

Embora esse desenho flexível dê ao programador liberdade para escolher quem trata erros, ele carrega uma armadilha pesada por padrão. Se ninguém nunca aguardar uma `Task` e ela lançar uma exceção, o erro fica efetivamente engolido até o encerramento do programa, quando o runtime finalmente imprime um aviso. Pior ainda: se outra tarefa estiver esperando indiretamente pela tarefa morta — por exemplo, aguardando itens chegarem em uma fila — o programa nunca encerra e simplesmente trava para sempre, silencioso e indecifrável. Elhage observa que, embora não seja literalmente verdade, o modelo mental 'por padrão, o `asyncio` engole completamente exceções fora da tarefa principal' descreve com precisão a experiência real de muitos desenvolvedores.

O modelo do `asyncio` funciona bem sempre que você realmente aguarda toda `Task` — logo, o passo seguinte de design é impor essa invariante estruturalmente por meio de uma regra simples de propriedade: se você cria uma tarefa, você é responsável por aguardar por ela. Elhage esboça primeiro um context manager assíncrono hipotético de tarefa única (`async with asyncio.create_task(background_task()) as task:`, anotado explicitamente como não sendo uma API real do Python) que aguarda a tarefa e relança qualquer exceção ao sair do bloco `async with`.

Como programas reais frequentemente disparam várias tarefas ou uma quantidade decidida dinamicamente, Elhage generaliza o esboço pegando emprestado o idioma de `contextlib.ExitStack`: um context manager assíncrono multitarefa (`async with TaskLauncher() as tasks:`) no qual tarefas só nascem via `tasks.create_task(...)` e todas são aguardadas antes de sair do bloco. Restringir a criação de tarefas ao `TaskLauncher` estabelece uma árvore explícita pai-filho: cada tarefa pertence a um pai claro responsável por aguardar suas exceções escapadas. Qualquer exceção não tratada sobe pela hierarquia pai-filho até ser capturada ou atingir a tarefa raiz e o `asyncio.run`, reaproximando a propagação de erros concorrentes da familiar pilha single-threaded.

### Princípio e Regra

- **Vincule o Tempo de Vida da Tarefa à Propriedade do Escopo Léxico:** Substitua a criação de tarefas soltas sem dono por um lançador delimitado por escopo (inspirado em `ExitStack`) para que toda tarefa criada tenha um pai explícito garantido a aguardar seu desfecho. *(Handles não aguardados dependem da memória do programador e engolem erros em travamentos silenciosos, enquanto escopos léxicos transformam a propriedade de tarefas em uma invariante estrutural.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Tarefas concorrentes não têm chamador para receber erros; o `asyncio` do Python adota uma 'terceira via' representando tarefas como objetos `Task` aguardáveis (como eventos, locks ou sockets) que reentregam exceções a quem os aguarda.
- Desvantagem: se ninguém aguarda uma `Task` que lança exceção, o erro fica efetivamente engolido até o fim do programa (quando um aviso é impresso); se outra tarefa espera por ela via fila, o programa trava para sempre em silêncio.
- Modelo mental prático do autor: 'por padrão, o `asyncio` engole completamente exceções fora da tarefa principal' (não literalmente verdade, mas descreve bem a experiência de muitos desenvolvedores).
- Invariante simples: quem cria uma tarefa é responsável por aguardá-la; esboçada primeiro como um `async with asyncio.create_task(background_task()) as task:` hipotético (não API real) e depois generalizada pelo idioma de `contextlib.ExitStack` em `async with TaskLauncher() as tasks:` com `tasks.create_task(...)`.
- Criar tarefas apenas via `TaskLauncher` forma uma hierarquia clara pai-filho onde exceções não tratadas sobem até serem tratadas ou chegarem à tarefa raiz e ao `asyncio.run`.

**O que inferimos para engenharia:**
- Além de engolir exceções, objetos `asyncio.create_task(...)` sem referência mantida no CPython podem até ser coletados pelo garbage collector no meio da execução — outro bug estrutural eliminado automaticamente quando as tarefas vivem dentro de um escopo pai.
- A analogia com `ExitStack` explica por que fan-out dinâmico exige um objeto contêiner passado ao corpo do `async with`, em vez de um bloco `with` aninhado para cada tarefa.

*A comparação produtor-consumidor com fila abaixo é uma criação original contrastando um travamento por `asyncio.create_task` não aguardado com propriedade delimitada por escopo.*

### Exemplo Prático (Exemplo Criado para Ensino): Substituindo um Travamento de Fila com `asyncio.create_task` Solto por um Escopo Proprietário

- **Cenário:** Uma corrotina produtora busca registros e envia para uma `asyncio.Queue` consumida por `main()`. Quando a produtora encontra um payload malformado e lança `KeyError`, o consumidor fica travado para sempre em `queue.get()`.
- **Implementação:** Proíba chamadas soltas de `asyncio.create_task(producer(q))` e coloque produtor e consumidor dentro de um escopo estruturado (`asyncio.TaskGroup` no Python 3.11+) para que o produtor tenha um pai que receba sua falha imediatamente.

```text
# BAD: producer crashes -> exception swallowed -> consumer hangs forever on q.get()
async def broken_pipeline():
    q = asyncio.Queue()
    asyncio.create_task(producer(q))  # unawaited handle!
    while (item := await q.get()) is not None:
        process(item)

# BETTER: scoped parent owns both tasks (with cancellation, see Section 4)
async def scoped_pipeline():
    q = asyncio.Queue()
    async with asyncio.TaskGroup() as tg:
        tg.create_task(producer(q))
        tg.create_task(consumer(q))
```

- **Resultado:** Toda corrotina em segundo plano tem um pai léxico explícito; nenhuma exceção fica sem ser aguardada até o encerramento do processo enquanto consumidores travam indefinidamente.

### Como Aplicar Passo a Passo

1. Busque na base de código por chamadas cruas a `asyncio.create_task`, `loop.create_task`, `Promise` sem `await`/`.catch` ou spawns de `Future` desconectados.
2. Introduza um único ponto de entrada de task-group / nursery por operação concorrente lógica em vez de disparar tarefas globalmente.
3. Passe o handle do task-group explicitamente como parâmetro quando funções auxiliares precisarem criar subtarefas, mantendo a propriedade de tempo de vida visível na assinatura.
4. Garanta que o ponto de entrada raiz (`asyncio.run` ou supervisor de topo) capture e registre erros não tratados de forma limpa, saindo com código diferente de zero.

- **Onde usar:** Serviços assíncronos em Python, pipelines produtor-consumidor, fan-outs de requisições e qualquer código concorrente baseado em handles aguardáveis de tarefas ou futures.
- **Quando evitar:** Não pare em um `TaskLauncher` que apenas aguarda sem cancelamento — como a Seção 3 prova, aguardar na saída do escopo sem cancelamento ainda gera deadlock quando o pai espera progresso de um filho.
- **Verificação:** Ative regras de lint ou revisão sinalizando chamadas soltas a `asyncio.create_task` e confirme que lançar um erro sintético dentro de qualquer tarefa criada propaga para fora do escopo envolvente em vez de imprimir `Task exception was never retrieved` na saída.

### Trade-Offs

- **Handles `Task` flexíveis sem opinião vs. escopos pai léxicos obrigatórios?** Handles sem opinião permitem que tarefas sobrevivam livremente ao criador, o que facilita atalhos fire-and-forget, mas torna exceções perdidas e travamentos silenciosos o modo de falha padrão. Escopos léxicos restringem tempos de vida a uma árvore, trocando desacoplamento arbitrário por entrega garantida de erros.
- **`async with` de tarefa única vs. lançador multitarefa no estilo `ExitStack`?** Um context manager de tarefa única atende pares fixos de forma limpa, mas não expressa contagens dinâmicas de fan-out; um contêiner no estilo `ExitStack` lida com N tarefas arbitrárias uniformemente ao custo de manter uma coleção de tarefas filhas na mesma fronteira de ciclo de vida.

### Erros Comuns e Anti-Padrões

- Chamar `asyncio.create_task(coro())` sem guardar nem aguardar a `Task` retornada dentro de um escopo gerenciado, torcendo para que 'simplesmente rode em segundo plano'.
- Confiar no aviso de encerramento do interpretador Python ('Task exception was never retrieved') para notar bugs em servidores de longa duração que quase nunca desligam limpos.

### Conexões no Cérebro

- **[confirms] philosophy-design** (better-together-or-better-apart): Confirma o princípio de Ousterhout de que operações de ciclo de vida fortemente acopladas (criar uma tarefa e aguardar seu erro/conclusão) pertencem juntas em uma mesma abstração, e não espalhadas entre chamadores.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Alinha-se à regra 'Termine o Que Começou' de PRAG sobre alocação de recursos: o mesmo escopo léxico que aloca uma tarefa concorrente deve assumir a responsabilidade de encerrá-la.

---

## 3. Por Que Escopos que Apenas Aguardam na Saída Ainda Falham: Deadlocks de Fan-Out e Vazamentos de Recursos Irmãos

- **Seção original:** Two problems (Deadlocks & Resource leaks)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/nelhage-structured-concurrency-errors#deadlocks-and-resource-leaks-without-cancellation

> **Em linguagem simples:** Apenas fazer o escopo pai aguardar todos os filhos na saída não basta. Se o pai bloquear dentro do bloco esperando por um filho que já quebrou, ele entra em deadlock antes de chegar à saída; e se um filho falha enquanto irmãos continuam rodando, essas tarefas irmãs viram recursos vazados — mas esperar cegamente que terminem só piora drasticamente os deadlocks.

### Teoria Completa e Raciocínio

À primeira vista, o `TaskLauncher` parece resolver o tratamento de erros concorrentes ao garantir que o pai eventualmente aguardará cada filho ao sair do bloco `async with`. Elhage expõe por que essa promessa quebra na prática por meio de dois modos de falha sérios e profundamente ligados: deadlocks e vazamentos de recursos.

Primeiro, deadlocks: o pai só aguarda seus filhos *se* realmente chegar ao final do context manager. Em programas concorrentes reais — especialmente em padrões fan-out / fan-in — o pai dispara tarefas e depois aguarda dentro do bloco que essas tarefas produzam resultados ou sinalizem conclusão. Elhage ilustra isso com um script estilizado de 4 jobs: `main()` abre `async with TaskLauncher() as tasks:`, cria quatro `asyncio.Event()` (`range(4)`), dispara `do_work(i, done)` para cada um e então executa `for ev in events: await ev.wait()`. Como `do_work` lança `ValueError("Oops, job 1 failed!")` quando `job_id == 1` antes de chamar `done_event.set()`, `events[1]` nunca é disparado. `main()` trava para sempre em `await ev.wait()`, nunca sai do `TaskLauncher` e nunca descobre a exceção. Como Elhage esclarece na nota 4, embora esse exemplo específico possa ser remendado removendo os `asyncio.Event` e usando `asyncio.gather` direto nos objetos `Task`, esse conserto ad-hoc falha sempre que não existe um mapeamento 1:1 limpo entre 'unidades de trabalho' e 'tarefas filhas'. Na prática, é extraordinariamente fácil cair nesse deadlock ao desenvolver um sistema concorrente.

Segundo, vazamentos de recursos: em programas single-threaded, recuperar de um erro não é só desenrolar o fluxo de controle — é desfazer ou limpar estado em voo associado à operação falha (liberar memória, fechar descritores de arquivo, restaurar estruturas de dados para um estado consistente). Em um programa concorrente, os recursos em voo ligados à operação falha incluem *outras tarefas ativas de execução*. Se uma tarefa dentro do `TaskLauncher` falha, suas tarefas irmãs precisam ser paradas ou ter oportunidade de limpar o trabalho abandonado, em vez de seguirem órfãs em segundo plano.

Crucialmente, os dois problemas formam um torno: a correção ingênua mais simples para vazamentos — fazer o `TaskLauncher` bloquear na saída até que toda tarefa irmã termine naturalmente — *piora drasticamente* o problema de deadlock. Se tarefas irmãs estiverem esperando por filas, barreiras ou canais alimentados pela tarefa morta (ou apenas rodando loops longos), esperar que saiam por conta própria trava para sempre ou atrasa a resposta ao erro por tempo ilimitado.

### Princípio e Regra

- **Trate Tarefas Irmãs Ativas como Recursos em Voo que Exigem Desmontagem Ativa:** Nunca assuma que um escopo pai pode aguardar passivamente por tarefas irmãs ou eventos sinalizados por filhos após uma falha; toda fronteira de espera precisa interromper ativamente os pares bloqueados. *(A espera passiva quebra sempre que unidades de trabalho e tarefas não têm mapeamento 1:1 ou quando tarefas irmãs se comunicam por eventos, filas ou canais que param de progredir após a morte de uma tarefa.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Esperar 'eventualmente' na saída só funciona se o pai realmente sair do context manager; se o pai aguardar trabalho de um filho que falhou, ocorre deadlock.
- Exemplo estilizado de fan-out / fan-in: `main()` usa `TaskLauncher` para lançar 4 tarefas `do_work(i, done)` (`range(4)`) com `asyncio.Event()`; `job_id == 1` lança `ValueError("Oops, job 1 failed!")` antes de `done_event.set()`, travando `for ev in events: await ev.wait()` indefinidamente.
- Nota 4: remover os `asyncio.Event` e chamar `asyncio.gather` nos objetos `Task` corrige o exemplo simples, mas falha quando não há mapeamento 1:1 entre 'unidades de trabalho' e 'tarefas filhas'.
- Experiência do autor: é extraordinariamente fácil cair nesses deadlocks, especialmente ao desenvolver inicialmente um sistema concorrente; é preciso um padrão geral/automático em vez de remendos ad-hoc.
- Vazamentos de recursos: a recuperação de erro concorrente precisa parar ou permitir limpeza das tarefas associadas junto com memória, file handles e invariantes de estruturas de dados.
- Apenas fazer o `TaskLauncher` aguardar todas as tarefas criadas antes de sair piora drasticamente o problema de deadlock.

**O que inferimos para engenharia:**
- A ressalva do mapeamento não 1:1 entre trabalho e tarefa se aplica diretamente a worker pools reais (ex.: 4 workers processando 1.000 jobs numa fila): `gather` nos workers não desbloqueia um pai preso em `Event`s por job ou `Queue.join()`, a menos que o escopo cancele o pai ou libere os waiters quando um worker cai.
- Tarefas irmãs órfãs não desperdiçam apenas CPU e memória — elas podem continuar mutando estado compartilhado, segurando conexões de banco ou disparando chamadas HTTP externas duplicadas para uma operação já abortada pelo chamador.

*O diagnóstico de deadlock em worker pool com `Queue.join()` abaixo é uma criação original ilustrando o cenário não 1:1 entre trabalho e tarefa citado por Elhage além do exemplo de 4 `Event`s.*

### Exemplo Prático (Exemplo Criado para Ensino): Diagnosticando um Deadlock de Worker Pool Não 1:1 (`Queue.join()` + Worker Morto)

- **Cenário:** Um processador batch cria 4 workers persistentes consumindo 500 itens de uma `asyncio.Queue` e chama `await queue.join()` dentro de um escopo que apenas aguarda na saída. Os 4 workers quebram por token de API expirado antes de chamar `queue.task_done()`.
- **Implementação:** Observe por que `asyncio.gather` não substitui ingenuamente `queue.join()` (500 jobs != 4 workers) e verifique que apenas cancelar a tarefa pai quando um worker falha quebra o congelamento em `await queue.join()`.

```text
# DEADLOCK PATTERN (wait-only launcher without parent cancellation):
# 1. Parent enqueues 500 jobs & blocks at `await queue.join()`
# 2. Worker #2 raises AuthExpiredError before `queue.task_done()`
# 3. `queue.join()` NEVER returns -> parent NEVER exits launcher block
# 4. Sibling workers keep hammering expired API -> leaked tasks + hang
#
# STRUCTURAL FIX (requires Section 4 cancellation):
# Scope detects Worker #2 error -> cancels Workers #1,#3,#4 AND cancels Parent
# -> `await queue.join()` immediately wakes with CancelledError
# -> scope awaits all 4 workers' cleanup -> re-raises AuthExpiredError!
```

- **Resultado:** Deixa claro por que nem `asyncio.gather` nem escopos que só aguardam na saída generalizam para arquiteturas reais de fan-out e worker pools sem cancelamento recíproco.

### Como Aplicar Passo a Passo

1. Audite todo `await event.wait()`, `await queue.get()`, `await queue.join()` ou leitura de canal dentro de um escopo pai perguntando: 'O que desbloqueia esta linha se um worker morrer?'
2. Identifique toda operação concorrente em que itens de trabalho superam o número de workers (mapeamento não 1:1) para não depender de premissas frágeis baseadas apenas em `gather`.
3. Faça inventário dos recursos em voo mantidos por tarefas irmãs (sockets abertos, transações de banco, arquivos temporários, chamadas externas) que vazam se os irmãos continuarem após a falha de um par.
4. Evolua qualquer wrapper de espera passiva para um escopo estruturado com cancelamento (`asyncio.TaskGroup`, nursery do Trio, `errgroup.WithContext` em Go).

- **Onde usar:** Pipelines fan-out / fan-in, worker pools, filas em múltiplos estágios e qualquer tarefa pai coordenando filhos por eventos, barreiras ou canais.
- **Quando evitar:** Fan-outs triviais 1:1 de funções puras onde cada unidade de trabalho é uma corrotina autocontida sem canais entre tarefas nem estado compartilhado de coordenação (embora mesmo nesses casos `TaskGroup` seja mais seguro que `gather` cru).
- **Verificação:** Escreva um teste de injeção de falha onde o job 1 de N lança exceção imediatamente antes de sinalizar seu evento/fila de conclusão e valide que o pai aborta em milissegundos sem nenhuma tarefa irmã restante.

### Trade-Offs

- **`asyncio.gather` ad-hoc em tarefas 1:1 vs. escopo geral com cancelamento?** `gather` elimina boilerplate de `Event` em listas 1:1 simples, mas não cancela irmãos de forma limpa por padrão e quebra em worker pools ou filas contínuas onde tarefas e itens de trabalho não têm relação 1:1.
- **Esperar passivamente por todos os irmãos em caso de erro vs. deixá-los soltos?** Soltar os irmãos vaza tarefas e recursos em voo; esperar passivamente sem cancelá-los piora drasticamente os deadlocks. Esse trade-off impossível é exatamente o que prova a necessidade do cancelamento.

### Erros Comuns e Anti-Padrões

- Bloquear o pai em `await ev.wait()` ou `await queue.join()` sem conectar falhas dos filhos ao cancelamento do pai.
- Implementar um `TaskLauncher` caseiro que captura um erro e faz loop `await task` em todos os irmãos restantes sem cancelá-los primeiro — transformando um bug em travamento infinito.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (concurrency): Confirma o alerta de PRAG de que acoplamento temporal e dependências ocultas de coordenação (como eventos e filas entre tarefas) são fontes primárias de deadlocks concorrentes.
- **[extends] arch-hard-parts** (managing-distributed-workflows): Espelha a compensação de falhas em workflows no nível de concorrência em processo: quando um ramo de um fan-out coordenado falha, o trabalho irmão precisa ser abortado e limpo ativamente em vez de abandonado.

---

## 4. Cancelamento Recíproco, a Árvore de Tarefas em 4 Passos e a Revelação da Concorrência Estruturada

- **Seção original:** I hate to cancel, but…, A tree of tasks with cancellation & Structured Concurrency
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/nelhage-structured-concurrency-errors#cancellation-and-structured-concurrency-trees

> **Em linguagem simples:** Para aguardar limpeza completa E reagir imediatamente a erros, qualquer paradigma concorrente geral e componível precisa incluir cancelamento — ainda que cancelar seja notoriamente difícil. Combinar cancelamento com uma árvore pai-filho gera um protocolo de 4 passos que restaura a semântica single-threaded de erros e limpeza, revelando exatamente o paradigma conhecido desde 2016 como Concorrência Estruturada (`asyncio.TaskGroup`, nurseries do Trio, `errgroup` em Go).

### Teoria Completa e Raciocínio

Elhage chega a uma conclusão relutante, porém inevitável: se quisermos *ao mesmo tempo* aguardar todas as tarefas filhas antes de retornar (capturando erros adicionais e garantindo limpeza de recursos) *e* responder prontamente ao erro de qualquer filho sem espera ilimitada, precisamos de um mecanismo geral de cancelamento que peça a tarefas arbitrárias para encerrar cedo diante de eventos em outra tarefa. Embora programas específicos consigam às vezes evitar cancelamento com mecanismos ad-hoc e raciocínio cuidadoso, nenhum paradigma concorrente geral e componível funciona sem ele.

Elhage reconhece abertamente por que o cancelamento é desconfortável: ele injeta um caminho de erro adicional e assíncrono em praticamente todo trecho de código, dificultando raciocínio e testes. Tentativas históricas de cancelamento — `pthread_cancel` em C, `Thread.stop` em Java e `Thread.terminate` em Ruby — foram sutilmente propensas a erro no melhor caso ou fundamentalmente inutilizáveis no pior. Ainda assim, sistemas modernos tornaram o cancelamento viável na prática por dois motivos: código concorrente já lida com eventos assíncronos, e os novos designs restringem onde o cancelamento pode ocorrer. Frameworks cooperativos como o `asyncio` do Python (que possui um mecanismo difuso de cancelamento, nota 5) limitam o cancelamento aos pontos de `await`, reduzindo drasticamente o caos potencial; Go adota outro conjunto de trade-offs codificando o cancelamento no objeto `Context` e exigindo checagem explícita.

Combinar cancelamento com a árvore pai-filho produz um algoritmo limpo de 4 passos para o `TaskLauncher`: (1) se *qualquer* tarefa lançada pelo `TaskLauncher` lançar exceção — incluindo a **própria tarefa pai** executando o corpo do context manager — cancelar todas as outras tarefas (todos os filhos *e* a própria tarefa pai); (2) oferecer às tarefas um mecanismo para detectar o cancelamento e limpar seus recursos reutilizando o tratamento normal de erros (ex.: lançar `CancelledError`, que pode ser capturada e relançada, ou deixar blocos `finally` e context managers executarem); (3) na saída do contexto `TaskLauncher`, aguardar *todas* as tarefas filhas saírem — com sucesso, com exceção não tratada ou por cancelamento; (4) por fim, se algum filho lançou erro, relançá-lo na tarefa pai. Com isso, erros concorrentes propagam, são capturados e acionam limpeza single-threaded de forma uniforme, exigindo em troca estrutura adicional: aninhar tarefas em uma hierarquia pai/filho com tempos de vida aninhados.

Elhage então revela a virada: esse exato paradigma — uma árvore de tarefas com tempos de vida aninhados e cancelamento automático subindo e descendo pela árvore — chama-se **Concorrência Estruturada**. Embora ele não tivesse visto outro texto derivando a ideia exatamente a partir do tratamento de erros, Elhage observa que muitas dessas ideias e componentes têm longa linhagem: o termo foi nomeado pela primeira vez (até onde ele sabe) em 2016 (sem citar o autor do termo no texto) e mais amplamente popularizado pelo framework **Trio** e pelo ensaio clássico aprofundado de **njs** (criador e mantenedor principal do Trio). Implementações prontas para produção já existem nos principais ecossistemas: o Python 3.11+ incluiu `asyncio.TaskGroup` (versão de produção do esboço `TaskLauncher`), o Trio chama o construto de **nursery**, e o pacote `errgroup` em Go oferece essencialmente a mesma semântica apoiado no pacote `context`. Outros desafios de concorrência certamente permanecem, mas escrever programas nesse estilo torna muito mais fácil produzir código concorrente correto e seguro.

### Princípio e Regra

- **Imponha a Invariante de 4 Passos da Árvore de Tarefas com Cancelamento:** Use escopos de concorrência estruturada (`asyncio.TaskGroup`, `nursery` do Trio, `errgroup.WithContext` em Go) para que qualquer falha em filho ou pai dispare cancelamento recíproco, limpeza padrão de recursos, barreira completa de saída para todos os filhos e propagação do erro para cima. *(Pontos delimitados de cancelamento (`await` ou `Context` explícito) evitam a corrupção de invariantes de mortes preemptivas (`Thread.stop`/`pthread_cancel`) ao mesmo tempo que garantem que nenhuma tarefa órfã nem travamento indefinido escape do escopo.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Aguardar todas as tarefas filhas (para erros e limpeza) e responder prontamente sem espera ilimitada exige um mecanismo geral de cancelamento; programas específicos podem contorná-lo de forma ad-hoc, mas um paradigma geral e componível não.
- Cancelamento é difícil por introduzir um caminho de erro assíncrono em quase todo o código; mecanismos históricos — `pthread_cancel` em C, `Thread.stop` em Java, `Thread.terminate` em Ruby — eram sutis/propensos a erro no melhor caso ou fundamentalmente inutilizáveis no pior.
- O cancelamento moderno é viável: sistemas cooperativos como `asyncio` do Python (que tem mecanismo difuso de cancelamento, nota 5) limitam o cancelamento a pontos de `await`; Go codifica cancelamento no `Context` exigindo checagem explícita com outros trade-offs.
- Árvore de tarefas com cancelamento em 4 passos: (1) qualquer erro em filho OU no pai cancela todas as outras tarefas (filhos E pai); (2) tarefas detectam cancelamento e limpam via idiomas normais de erro (`CancelledError` capturada/relançada, `finally`, context managers); (3) na saída, aguarda todos os filhos saírem (sucesso, erro ou cancelamento); (4) relança erro(s) dos filhos no pai.
- Trade-off: exige aninhar tarefas em hierarquia pai/filho com tempos de vida adequadamente aninhados.
- Chamado 'Structured concurrency' (muitas ideias e componentes têm longa linhagem; nomeado pela primeira vez em 2016 até onde o autor sabe, sem citar o nome do autor do termo no texto), mais amplamente popularizado pelo Trio e pelo ensaio aprofundado de `njs` (criador e mantenedor principal do Trio).
- Equivalentes de produção: `asyncio.TaskGroup` no Python 3.11+, 'nursery' no Trio, e pacote `errgroup` em Go apoiado em `context`.

**O que inferimos para engenharia:**
- Como vários irmãos podem falhar simultaneamente durante o teardown de cancelamento, o Python 3.11+ combina `TaskGroup` com `ExceptionGroup` / `except*`, enquanto o `errgroup.Wait()` do Go retorna o primeiro erro não nulo — uma diferença importante de API ao portar o padrão entre linguagens.
- Capturar `CancelledError` em Python (ou ignorar `ctx.Done()` em Go) sem relançar ou encerrar quebra todo o contrato de vivacidade da concorrência estruturada e reintroduz exatamente os travamentos que a árvore deveria impedir.

*As implementações lado a lado em Python 3.11 (`asyncio.TaskGroup`) e Go (`errgroup.WithContext`) abaixo são criações originais demonstrando a árvore de 4 passos de Elhage no problema de fan-out com 4 jobs.*

### Exemplo Prático (Exemplo Criado para Ensino): Concorrência Estruturada em Produção no Python 3.11 (`TaskGroup`) e em Go (`errgroup`)

- **Cenário:** Quatro jobs concorrentes mantêm conexões de rede e sinalizam conclusão; o job 1 falha imediatamente enquanto os jobs 0, 2 e 3 ainda rodam e precisam fechar suas conexões de forma limpa sem travar o pai.
- **Implementação:** Use `asyncio.TaskGroup` em Python (com limpeza em `async with` / `finally` diante de `CancelledError`) ou `errgroup.WithContext` em Go (checando `ctx.Done()` e limpando via `defer`) para que cancelamento de irmãos, barreira de saída e relançamento de erro sejam automáticos.

```text
# Python 3.11+ (asyncio.TaskGroup)
async def do_work(job_id: int) -> None:
    conn = await open_conn(job_id)
    try:
        if job_id == 1:
            raise ValueError("Oops, job 1 failed!")
        await process_job(conn, job_id)  # awaits -> cooperative cancel point
    finally:
        await conn.close()  # runs on success, error, OR CancelledError

async def main() -> None:
    async with asyncio.TaskGroup() as tg:
        for i in range(4):
            tg.create_task(do_work(i))
    # Reaches here ONLY if all 4 succeeded; otherwise cancels siblings,
    # awaits all finally cleanups, and raises ExceptionGroup!

// Go (golang.org/x/sync/errgroup + context)
g, ctx := errgroup.WithContext(parentCtx)
for i := 0; i < 4; i++ {
    id := i
    g.Go(func() error {
        conn, err := openConn(ctx, id)
        if err != nil { return err }
        defer conn.Close() // runs on normal exit, error, or ctx cancellation
        return processJob(ctx, conn, id)
    })
}
if err := g.Wait(); err != nil { return err }
```

- **Resultado:** O erro do job 1 cancela os jobs 0, 2 e 3 imediatamente no próximo `await` / `ctx.Done()`, executa o `close()` de cada conexão, aguarda todos os 4 terminarem o unwind e entrega o erro de forma limpa ao chamador.

### Como Aplicar Passo a Passo

1. Adote a primitiva nativa de concorrência estruturada do seu runtime (`asyncio.TaskGroup` no Python 3.11+, `open_nursery()` no Trio, `errgroup.WithContext` em Go).
2. Propague tokens de cancelamento (`ctx context.Context` em Go) ou pontos cooperativos de `await` em toda chamada de I/O e loop longo para que irmãos saiam rapidamente ao serem cancelados.
3. Mantenha a limpeza de recursos nos construtos padrão de unwinding (`finally`, `async with`, `defer`, RAII/`drop`) e NUNCA engula `CancelledError` sem relançar.
4. Projete hierarquias de tarefas com tempos de vida aninhados: passe um `TaskGroup`/nursery pai para dentro apenas quando a tarefa de fundo da função chamada realmente compartilhar aquele tempo de vida externo.

- **Onde usar:** Todo fan-out concorrente, handler de requisição que dispara subtarefas, pipeline de fundo ou gerenciador de ciclo de vida de serviços em Python, Go e outros runtimes com suporte a concorrência estruturada.
- **Quando evitar:** Não force tempos de vida verdadeiramente independentes (como requisições de clientes distintos) no mesmo grupo com cancelamento compartilhado onde uma falha derrubaria todas as outras requisições — cada requisição independente deve ter sua própria árvore de tarefas.
- **Verificação:** Teste as duas direções de falha: (1) um filho lança exceção e cancela o pai e os irmãos, e (2) o pai lança exceção no corpo do escopo e cancela todos os filhos; verifique se todos os hooks de limpeza executam antes da saída do escopo.

### Trade-Offs

- **Cancelamento cooperativo implícito (`await` + `CancelledError` no `asyncio`) vs. checagem explícita de token (`context.Context` em Go)?** O cancelamento implícito em pontos de `await` reduz boilerplate e propaga automaticamente por bibliotecas assíncronas aninhadas, mas implica que quase qualquer `await` pode lançar `CancelledError` (inclusive na limpeza se não protegida com cuidado). O `Context` explícito do Go torna todo ponto de cancelamento visível e local, ao custo de passar `ctx` em toda assinatura e do risco de esquecer `ctx.Done()` em loops fechados.
- **Tempos de vida estritamente aninhados vs. tarefas de fundo livremente soltas?** A concorrência estruturada impõe disciplina arquitetural real — uma função não pode disparar silenciosamente uma tarefa que sobreviva ao seu retorno a menos que o chamador passe explicitamente um `TaskGroup`/nursery externo. Essa restrição previne vazamentos invisíveis e estado pendente ao custo de planejar tempos de vida antecipadamente.

### Erros Comuns e Anti-Padrões

- Escrever `except BaseException:` (ou capturar `CancelledError` sem relançar) em código assíncrono Python, quebrando o desmontamento do escopo.
- Usar `errgroup.Group{}` sem `errgroup.WithContext` em Go — ou passar `context.Background()` em vez do `ctx` derivado do grupo nas chamadas de I/O filhas — fazendo as goroutines irmãs ignorarem a falha de um par.

### Conexões no Cérebro

- **[updates] pragmatic-programmer** (concurrency): Atualiza o capítulo de concorrência de PRAG com primitivas modernas de concorrência estruturada (`asyncio.TaskGroup`, nurseries do Trio, `errgroup` em Go) que eliminam classes inteiras de tarefas órfãs e corridas no desligamento.
- **[confirms] philosophy-design** (modules-should-be-deep): Um `TaskGroup` ou nursery é um módulo profundo clássico: atrás de uma interface mínima de `async with`, esconde registro de filhos, cancelamento recíproco, barreira de espera e agregação de erros.

---

## 5. Coda: Por Que Tratamento Estruturado de Erros Compensa no Dia 0, Até em Protótipos Descartáveis

- **Seção original:** Coda: Why error-handling?
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/nelhage-structured-concurrency-errors#error-handling-as-development-experience

> **Em linguagem simples:** Engenheiros costumam tratar o tratamento de erros como uma tarefa de 'robustez de produção' para adicionar depois, em escala ou diante de entradas estranhas de rede. Elhage inverte essa lente: a concorrência estruturada paga seu maior dividendo imediato no loop inicial bagunçado de desenvolvimento — corrigindo erros bobos rápido — porque, sem ela, erros triviais viram deadlocks, exceções engolidas ou falhas escondidas até o fim da execução inteira.

### Teoria Completa e Raciocínio

Programadores rotineiramente classificam o tratamento de erros como uma disciplina de 'software sério' ou 'produção' — algo em que se investe para escala, alta confiabilidade, múltiplos ambientes ou entradas hostis da rede. Embora todas essas preocupações de produção sejam realmente importantes, Elhage explica que todo o seu caminho até a concorrência estruturada começou no extremo oposto do ciclo de vida do software: a experiência de desenvolvimento (DX) ao escrever código novo do zero.

Todo programa novo — concorrente ou single-threaded — passa por uma fase inicial intensa dominada por 'erros bobos' (erros de digitação, campos trocados, deslizes simples de lógica) em que a produtividade depende de um loop interno rápido: 'rodar o programa, ver o erro bobo, corrigir o erro bobo'. Em código single-threaded, o unwinding padrão de pilha serve esse loop sem esforço: um erro bobo imprime um stack trace limpo e encerra na hora para você corrigir e rodar novamente em segundos.

Fora de um framework de concorrência estruturada, esse loop básico se quebra de forma frustrante. Erros bobos que deveriam falhar na hora com um traceback legível viram deadlocks misteriosos, falhas engolidas em silêncio ou processos travados cujas mensagens se perdem no scrollback de tarefas irmãs ruidosas. Pior ainda: tentativas ad-hoc aparentemente 'naturais' de tratar erros muitas vezes pioram a DX: Elhage cita o instinto comum de encaminhar erros ao longo de um pipeline para coletar e logar tudo em um só lugar no fim de uma grande operação concorrente. Embora funcione no papel, esse padrão faz você só descobrir *qualquer* erro quando o programa inteiro termina — tornando o desenvolvimento interativo sofrido.

Por isso, adotar concorrência estruturada — seja via biblioteca nativa (`TaskGroup`, nursery, `errgroup`) ou simplesmente como mentalidade e paradigma de desenho quando não existe biblioteca pronta no ambiente — paga dividendos quase imediatamente, até mesmo em protótipos descartáveis. Em vez de um imposto que só se paga 'um dia em produção', a concorrência estruturada é um ganho de velocidade e depurabilidade no Dia 0.

### Princípio e Regra

- **Otimize Caminhos de Erro Concorrentes para Feedback Imediato, Não Agregação no Final:** Comece todo protótipo concorrente dentro de um escopo estruturado fail-fast para que bugs triviais abortem imediatamente com um stack trace claro em vez de travar ou acumular até o fim do job. *(Loops curtos de feedback dominam a velocidade inicial de desenvolvimento; adiar o reporte de erros para o fim do pipeline esconde bugs atrás de minutos de execução desperdiçada e obscurece a causa raiz.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O tratamento de erros costuma ser enquadrado como preocupação de 'robustez', 'produção', 'escala' ou 'software sério' (entradas inesperadas de rede, ambientes diversos).
- Elhage chegou a essa lente pela direção oposta: a experiência de desenvolvimento ao escrever código novo do zero, onde a fase inicial de 'erros bobos' exige um loop rápido de 'rodar programa, ver erro bobo, corrigir erro bobo'.
- Fora da concorrência estruturada, erros bobos que imprimiriam um stack trace limpo e sairiam no código single-threaded viram deadlocks, exceções engolidas ou falhas ainda mais perversas.
- Tentativas ad-hoc de tratar erros podem piorar a DX — ex.: encaminhar erros por um pipeline para coletar e logar todos no fim de uma grande operação concorrente atrasa a descoberta de qualquer erro até o programa inteiro terminar.
- Adotar concorrência estruturada — como biblioteca ou mesmo só como mentalidade/paradigma quando não há biblioteca disponível — torna programas concorrentes drasticamente mais fáceis de escrever e depurar imediatamente, até em protótipos descartáveis.

**O que inferimos para engenharia:**
- Em ambientes sem bibliotecas nativas de concorrência estruturada (ex.: runtimes antigos ou orquestração de subprocessos em shell), aplicar a mentalidade manualmente significa: registrar PIDs/handles filhos em um único dono, ligar sinais de primeira falha (`SIGTERM`/canal de abort) a todos os irmãos, aguardar todos saírem e expor o primeiro erro na hora.
- Para agentes de código de IA iterando em código concorrente, concorrência estruturada fail-fast vale em dobro: um agente rodando teste contra um travamento sem estrutura queima todo o timeout da ferramenta sem stack trace, enquanto um escopo estruturado devolve a linha exata da falha em milissegundos.

*A comparação abaixo entre um coletor ad-hoc de erros no fim do pipeline e um escopo estruturado fail-fast é uma criação original ilustrando o alerta do Coda de Elhage.*

### Exemplo Prático (Exemplo Criado para Ensino): Loop de Desenvolvimento Fail-Fast vs. Coleta Tardia de Erros no Fim do Pipeline

- **Cenário:** Você prototipa um scraper concorrente processando 500 páginas em 10 workers, com um erro de digitação no parser (`row['titel']`) que falha na página #1 enquanto o lote inteiro leva 3 minutos.
- **Implementação:** Compare acumular erros numa lista `errors` logada só depois das 500 páginas contra rodar os workers em um `asyncio.TaskGroup` (deixando um modo opcional `--collect-all` apenas quando sucesso parcial em lote for explicitamente desejado em produção).

```text
# SLOW DEV LOOP (ad-hoc error forwarding to end of pipeline):
# errors = []
# for page in 500_pages: worker catches KeyError('titel') -> errors.append(e)
# ...wait 3 full minutes... -> prints 500 identical KeyErrors at the end!

# FAST DEV LOOP (structured concurrency default):
async def run_prototype(pages: list[str]) -> None:
    async with asyncio.TaskGroup() as tg:
        for batch in chunk(pages, 10):
            tg.create_task(scrape_batch(batch))
# Page #1 raises KeyError('titel') -> remaining 9 workers cancel in <50ms
# -> clean traceback printed immediately -> fix typo & re-run in 2 seconds!
```

- **Resultado:** Reduz cada ciclo de depuração de 'erro bobo' de minutos de espera silenciosa ou scrollback poluído para stack traces instantâneos e acionáveis desde o primeiro protótipo.

### Como Aplicar Passo a Passo

1. Adote `TaskGroup`, `nursery` do Trio ou `errgroup.WithContext` no Dia 0 do protótipo — não adie concorrência estruturada para a fase de 'endurecimento de produção'.
2. Use cancelamento fail-fast por padrão para erros inesperados de programação (typos, erros de tipo, falhas de asserção) mesmo em jobs batch; capture e agregue apenas erros de domínio *esperados* explicitamente.
3. Ao trabalhar em linguagem ou script sem biblioteca pronta de nursery, aplique a mentalidade manualmente (dono explícito, sinal de abort na primeira falha, espera pela limpeza de todos).
4. Cronometre seu loop interno de depuração: se um erro proposital em um worker demorar mais de ~1 segundo para exibir um stack trace e sair, corrija o escopo de concorrência antes de escrever mais lógica de negócio.

- **Onde usar:** Protótipos concorrentes do zero, scripts de dados, ferramentas CLI, harnesses de teste e serviços de produção.
- **Quando evitar:** Separe coleta de falhas parciais do cancelamento fail-fast apenas quando um job batch exigir explicitamente conclusão best-effort de itens independentes — e, mesmo assim, capture somente exceções estreitas esperadas por item, deixando bugs inesperados cancelarem o grupo imediatamente.
- **Verificação:** Introduza um `NameError` ou desreferência nula proposital em um worker do protótipo e confirme que a execução inteira aborta imediatamente com um traceback limpo e código de saída diferente de zero.

### Trade-Offs

- **Cancelamento estruturado fail-fast vs. pipeline que coleta todos os erros?** Coletar todos os erros pode ser útil em relatórios finais de validação de registros independentes, mas durante o desenvolvimento ou diante de bugs inesperados esconde a falha até o fim do job — atrasando o feedback e desperdiçando computação. Separe rejeições esperadas de domínio (coletadas) de bugs inesperados (cancelamento fail-fast).
- **Usar concorrência estruturada em protótipo descartável vs. threads cruas 'rápidas'?** Threads cruas economizam duas linhas no início, mas custam múltiplos desse tempo perseguindo travamentos silenciosos, Ctrl-C manuais e tracebacks enterrados durante os bugs iniciais. A concorrência estruturada é, na prática, mais rápida até para scripts descartáveis.

### Erros Comuns e Anti-Padrões

- Envolver o corpo de todo worker em um `try/except Exception as e: error_queue.put(e)` amplo durante a prototipação, escondendo um erro da linha 1 até o fim de um lote de 10 minutos.
- Pular concorrência estruturada em protótipos assumindo que tratamento de erros é 'coisa só para robustez em produção'.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirma diretamente 'Programas Mortos Não Mentem' e 'Quebre Cedo' de PRAG: falhas rápidas e inequívocas aceleram a depuração muito mais do que engolir ou adiar erros.
- **[extends] legacy-code** (working-with-feedback): Estende a ênfase de Feathers em loops curtos de feedback para bases concorrentes: a concorrência estruturada restaura o feedback rápido e determinístico de falhas onde tarefas sem estrutura o destroem.

---

## Diagramas e Modelos Visuais

### Diagnostic Matrix (Original Synthesis) — Os Quatro Modos de Falha do Tratamento de Erros Concorrente Sem Estrutura

- **O que mostra:** Mostra o que acontece quando uma tarefa de fundo lança um erro em quatro abordagens não estruturadas: queda apenas da thread (Python/Java), queda do processo inteiro (Go/Rust/C++), `asyncio.Task` não aguardada e `TaskLauncher` que só aguarda na saída sem cancelamento.
- **Como ler:** Leia cada faixa horizontal da esquerda para a direita, do disparo do erro em segundo plano ao estado resultante do sistema — vendo como todas falham por corrupção/travamento silencioso ou por raio de impacto excessivo.
- **Insight central:** Todo passo aquém de uma árvore de tarefas com cancelamento apenas troca um modo de falha ruim (zumbi exit-0, queda de daemon, travamento silencioso em fila) por outro (deadlock em `Event.wait()` de fan-out).

```text
1) PYTHON / JAVA THREADS (thread dies, process continues)
   background_thread() --[ValueError]--> [X] thread dead
   main()              --[sleep(5s)]---> "All done, exiting!" -> exit code 0 (!)

2) GO / RUST / C++ (unscoped global abort)
   monitoring_goroutine() --[panic]----> [X] ENTIRE CRITICAL DAEMON CRASHED (!)

3) RAW ASYNCIO TASK (unawaited handle)
   producer_task() --[error]-----------> [X] swallowed until exit warning
   consumer_task() --[await q.get()]---> ...HANGS FOREVER (silent)...

4) WAIT-ONLY TASKLAUNCHER (no cancellation)
   do_work(job=1)  --[ValueError]------> [X] never calls done_event.set()
   main()          --[await ev.wait()]--> ...DEADLOCK (never exits block)...
```

### Protocol Flow (Original Synthesis) — A Árvore de Tarefas em 4 Passos da Concorrência Estruturada (`TaskGroup` / Nursery / `errgroup`)

- **O que mostra:** Visualiza a árvore pai-filho com tempos de vida aninhados e o ciclo exato em quatro passos disparado quando uma tarefa filha ou o corpo do pai lança uma exceção dentro de um escopo de concorrência estruturada.
- **Como ler:** Siga os passos [1] a [4] a partir da origem da falha (`Filho 1` ou `Pai`) para fora pelo cancelamento recíproco, para baixo na limpeza padrão de cada tarefa (`finally`/`defer`), pela barreira de saída aguardando todos e, por fim, para cima com o erro relançado ao chamador.
- **Insight central:** Tempos de vida aninhados + cancelamento recíproco transformam erros concorrentes de volta em unwinding de pilha single-threaded: interrupção imediata, limpeza determinística de recursos, zero irmãos vazados e propagação limpa para cima.

```text
               +--------------------------------------------+
               |    ENCLOSING CALLER  (receives error [4])  |
               +---------------------+----------------------+
                                     ^  [4] Re-raise child error(s)
               +---------------------+----------------------+
               |  STRUCTURED SCOPE (TaskGroup/nursery/errgp)|
               |  Parent Body   <----[1] cancel parent too  |
               +----+----------------+----------------+-----+
                    |                |                |
         [1] cancel |     [FAULT!]   |     [1] cancel |
                    v                |                v
              +----------+     +-----+----+     +----------+
              | Child 0  |     | Child 1  |     | Child 2  |
              | [2] clean|     | raises   |     | [2] clean|
              | finally/ |     | Error!   |     | finally/ |
              | defer    |     +----------+     | defer    |
              +----+-----+          |           +----+-----+
                   |                |                |
                   +----------------+----------------+
                                    v
               [3] EXIT BARRIER: wait until ALL children exit
                   (normal, error, or CancelledError cleanup)
```

## Comparação dos Modelos de Tratamento de Erros Concorrentes

| Modelo | Runtimes Representativos | Comportamento em Erro Não Tratado | Modo de Falha Principal | Limpeza e DX no Desenvolvimento |
| --- | --- | --- | --- | --- |
| Unwinding de pilha single-threaded (base) | Exceções C++/Python/Java, `Result`/`drop` Rust, `err`/`defer` Go, `goto error` C | Sobe pela pilha até o chamador ou ponto de entrada | Não se aplica diretamente a múltiplas tarefas | Limpeza ordenada de frames; stack trace imediato em erros bobos |
| Queda local da thread e continuação | `threading` em Python, `Thread` em Java | Loga o erro, mata apenas a thread falha e mantém o processo vivo | Estado zumbi não testado, deadlocks, código de saída `0` enganoso | Irmãos continuam rodando; reinício manual e scrollback poluído |
| Aborte do processo inteiro | Panic em goroutine Go, Rust, exceção não tratada em C++ | Imprime o erro e encerra o processo inteiro imediatamente | Marreta grossa: panic auxiliar de monitoramento derruba daemon crítico | Feedback alto no dev, mas péssimo isolamento de impacto em daemons |
| Handles aguardáveis sem estrutura | `asyncio.create_task` cru em Python | Reentrega exceção apenas se/quando alguém aguardar a `Task` | Tarefas não aguardadas engolem erros até a saída -> travamentos eternos | Flexível porém frágil; `asyncio` parece engolir erros de segundo plano |
| Concorrência estruturada (árvore com cancelamento) | `asyncio.TaskGroup` Python 3.11+, `nursery` Trio, `errgroup` + `context` Go | Cancela irmãos + pai, aguarda limpeza de todos e relança no pai | Exige estrutura de tempos de vida aninhados e higiene de cancelamento | Reaproveita limpeza `finally`/`defer`; stack traces imediatos até em protótipos |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] pragmatic-programmer#concurrency** (2026-03-23): Atualiza a orientação de concorrência de PRAG com a concorrência estruturada consolidada (`asyncio.TaskGroup` no Python 3.11+, nurseries do Trio, `errgroup` + `context` em Go), mostrando como derivar árvores de tarefas a partir do tratamento de erros evita sistematicamente deadlocks, tarefas irmãs vazadas e travamentos silenciosos.
- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-03-23): Confirma 'Quebre Cedo' e 'Termine o Que Começou' em sistemas concorrentes: deixar uma thread morta terminar com código `0` ou adiar erros para o fim do pipeline sabota tanto invariantes de produção quanto a velocidade do Dia 0, enquanto árvores com escopo expõem falhas imediatamente na fronteira correta.
- **[UPDATES] philosophy-design#define-errors-out-of-existence** (2026-03-23): Estende o princípio estrutural de tratamento de erros de Ousterhout para código concorrente: em vez de parafusar filas ad-hoc de encaminhamento de erros em tarefas cruas, restringir a execução a escopos pai-filho com cancelamento elimina por construção classes inteiras de exceções não aguardadas, irmãos órfãos e deadlocks de fan-out.
- **[CONFIRMS] philosophy-design#better-together-or-better-apart** (2026-03-23): Confirma que responsabilidades fortemente acopladas de ciclo de vida — criar tarefas concorrentes, cancelar pares em falha, aguardar limpeza e propagar erros — pertencem juntas dentro de um único construto delimitado por escopo (`TaskGroup` / nursery / `errgroup`) em vez de espalhadas em pontos desconectados.
