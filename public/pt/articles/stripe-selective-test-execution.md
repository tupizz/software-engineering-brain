# ART-08 · Execução Seletiva de Testes na Stripe: CI Rápido para um Monorepo Ruby de 50 Milhões de Linhas

> Como a Stripe reduz a execução no CI para ~5% dos testes na média (0,5% na mediana) e <10% do custo computacional em 50.000 builds semanais usando interceptação de syscalls open via LD_PRELOAD, roaring bitmaps, hashdeep e Monotonic Revision IDs.

- **Autor / Organização:** Aditya Anchuri (Tech Lead, Ruby Infra Platform) · Stripe
- **Publicado em:** 2026-04-09
- **Trilha:** Engenharia de Software Nativa de IA
- **Fonte Original:** https://stripe.dev/blog/selective-test-execution-at-stripe-fast-ci-for-a-50m-line-ruby-monorepo
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/stripe-selective-test-execution
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 14/18 extracted (1 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Rodar uma suíte Ruby de 100.000 arquivos e 1,2 milhão de testes em 50.000 builds semanais (ritmo que cresce ainda mais com adoção de IA na engenharia) é inviável em custo e tempo — mas análise estática de dependências falha em Ruby porque metaprogramação, despacho dinâmico, ramificações por configuração/ambiente e entradas não-Ruby (YAML, JSON, fixtures, templates, arquivos gerados) levam a subseleção perigosa ou superseleção lenta.
- **Público-alvo:** Engenheiros de produtividade de desenvolvimento e plataforma CI/CD, arquitetos de infraestrutura para monorepos, engenheiros staff operando grandes suítes em linguagens dinâmicas (Ruby, Python, JS/TS) e líderes de engenharia escalando verificação para taxas de commit aceleradas por IA.
- **Argumento central:** Para tornar a execução seletiva de testes rápida e segura em um monorepo altamente dinâmico, pare de adivinhar dependências estaticamente e pare de pagar o custo de rastreamento linha a linha: observe chamadas reais de sistema `open` no nível do SO via interceptador `LD_PRELOAD` com escopos hierárquicos, inverta esses logs em roaring bitmaps (3 bilhões de pontos), detecte mudanças em arquivos versionados e gerados com `hashdeep`, adicione guardrails pragmáticos e ancore cada build deterministicamente com uma consulta única por Monotonic Revision ID.
- **Progressão:** O artigo apresenta a escala de 50 milhões de linhas e o crescimento do volume de CI impulsionado por IA, explica por que a análise estática quebra em Ruby e introduz o `file_access_interceptor` via `LD_PRELOAD`, detalha casos extremos de syscall, performance no caminho crítico e escopos hierárquicos, percorre o pipeline distribuído do agendador até o índice de 3 bilhões de pontos em roaring bitmaps, explica a detecção de mudanças com `hashdeep` e guardrails especiais, e conclui com MongoDB + Monotonic Revision IDs para baselines reprodutíveis e quatro regras portáveis.

### Como Explicar para Humanos

Imagine um galpão de 100.000 salas onde ler a planta (análise estática) deixa passar portas ocultas e planilhas de apoio (YAML, fixtures). Em vez de instalar câmeras pesadas gravando cada passo (cobertura linha a linha), a Stripe coloca um sensor ultraleve em cada porta (`LD_PRELOAD` na syscall `open`), anota quais salas cada inspetor abriu de fato, compacta esse mapa em um índice bitmap e, quando uma sala muda, aciona só os inspetores que abriram aquela porta — somados a algumas rondas obrigatórias.

### Como Operacionalizar em LLMs

Aplique esta arquitetura ao projetar ou depurar execução seletiva de testes (análise de impacto de testes) em monorepos de linguagens dinâmicas ou poliglotas: observe aberturas de arquivo na fronteira de syscall do SO (`LD_PRELOAD` propagado para filhos) em vez de analisar ASTs ou rastrear execução linha a linha; mantenha o caminho crítico da interceptação restrito a append em log temporário por processo; atribua acessos via pilha hierárquica de escopos (raiz `r` -> arquivo de teste); inverta logs em roaring bitmaps para uniões rápidas; faça hash de toda a árvore (git + artefatos gerados) com `hashdeep`; aplique guardrails explícitos (testes que falharam antes, testes obrigatórios de globbing, linters seletivos); e busque baselines reprodutíveis via consulta única no banco usando Monotonic Revision IDs.

## Princípios Centrais

- **Escolha um Sinal de Dependência Robusto ao Dinamismo da Linguagem:** Em linguagens dinâmicas com metaprogramação, ramificações por configuração e ativos fora do código, observar acessos reais a arquivos em execução supera grafos estáticos frágeis.
- **Instrumente na Fronteira de Syscall, Não Linha a Linha:** Interceptar syscalls `open` no SO e apenas anexar registros fora do caminho crítico captura dependências de código e não-código com fração do custo do rastreamento linha a linha.
- **Modele Dependências Globais com Honestidade via Pilhas de Escopo:** Escopos hierárquicos (`raiz -> arquivo de teste`) garantem que primitivas pré-carregadas compartilhadas expandam automaticamente o impacto para todos os testes dependentes em vez de mascarar acoplamento global.
- **Sirva Baselines Reprodutíveis com Metadados Monotônicos em Consulta Única:** Ordenar datasets completos de seleção por Monotonic Revision IDs em banco de dados elimina buscas lentas no histórico git ao iniciar o build e torna toda seleção depurável e determinística.
- **Adicione Guardrails Pragmáticos Sobre a Seleção Algorítmica:** A interseção pura de arquivos alterados falha em globbing de diretórios, quebra expectativas sobre falhas anteriores e dispara linters no repo inteiro; regras explícitas fecham essas três brechas.

---

## 1. Escala de CI de 50M Linhas e Interceptação Dinâmica de Arquivos via LD_PRELOAD

- **Seção original:** Introduction & Building a dependency graph by intercepting file opens
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/stripe-selective-test-execution#ste-scale-and-dynamic-file-interception

> **Em linguagem simples:** Quando um monorepo atinge 50 milhões de linhas de Ruby e 50.000 builds semanais (acelerados pela adoção de IA), grafos estáticos falham em metaprogramação e arquivos de configuração. A Stripe resolve isso dinamicamente com uma biblioteca compartilhada leve em C++ via `LD_PRELOAD` (`file_access_interceptor`) que grava cada arquivo realmente aberto pelo teste — inclusive em processos filhos.

### Teoria Completa e Raciocínio

O monorepo Ruby da Stripe soma cerca de 50 milhões de linhas de código sustentadas por ~100.000 arquivos de teste Ruby e ~1,2 milhão de unidades de teste. Rodar toda a suíte sequencialmente de ponta a ponta levaria quatro meses; mesmo distribuída em workers massivamente paralelos para terminar em poucos minutos, a Stripe executa cerca de 50.000 builds por semana — um volume que continua crescendo à medida que a adoção de IA acelera a taxa de commits e a produtividade dos times. A Execução Seletiva de Testes (chamada internamente de 'STE') mantém o CI rápido e viável executando em média ~5% da suíte completa, com mediana de 0,5% (pelo menos metade dos builds roda menos de 0,5% dos testes, frequentemente algumas centenas de testes para uma mudança típica), gastando menos de 10% da computação de uma estratégia 'rodar tudo sempre' sem perder segurança.

Embora a análise estática de dependências — analisar código-fonte e seguir imports explícitos — funcione bem em ecossistemas com fronteiras modulares rígidas (inclusive em outras bases dentro da própria Stripe), o Ruby mantém válvulas de escape em tempo de execução que inviabilizam a predição estática perfeita mesmo sob convenções internas rigorosas. Aditya Anchuri destaca três bloqueios específicos: (1) metaprogramação e despacho dinâmico alteram o comportamento em runtime; (2) configuração e variáveis de ambiente decidem quais ramificações executam; e (3) testes dependem constantemente de entradas não-Ruby como configurações YAML/JSON, templates, fixtures e artefatos gerados. Assim, qualquer aproximação estática falha em uma de duas direções: subseleção perigosa (esquecer uma dependência real e pular um teste que deveria falhar) ou superseleção lenta (incluir coisas demais e degenerar para 'rodar tudo').

Em vez de adivinhar o que um teste poderia tocar, a Stripe registra o que ele de fato tocou em runtime e reexecuta testes cujos arquivos previamente abertos intersectam os arquivos alterados. Um grafo de dependências no nível de arquivo traz duas vantagens decisivas: captura entradas não-Ruby naturalmente e opera com baixíssimo overhead frente ao rastreamento linha a linha. A peça central é o `file_access_interceptor`, uma biblioteca compartilhada C++ construída internamente e carregada via `LD_PRELOAD`, que cumpre exatamente três funções: (1) expor uma API externa para o test runner informar o 'escopo' ativo do teste em execução; (2) interceptar syscalls `open` (e variantes) no sistema operacional para mapear cada arquivo aberto ao escopo vigente; e (3) propagar o `LD_PRELOAD` para processos filhos gerados por fork ou spawn (em analogia a um worm ou vírus), garantindo que leituras em subprocessos continuem atribuídas ao escopo correto do teste.

### Princípio e Regra

- **Observe I/O Real de Arquivos em Runtime em Vez de Adivinhar Imports Dinâmicos:** Quando uma linguagem permite metaprogramação, despacho orientado a configuração ou entradas fora do código, derive dependências de teste interceptando aberturas de arquivo no SO em toda a árvore de processos em vez de depender só de análise estática de AST. *(Observar aberturas de arquivo captura automaticamente carregamentos dinâmicos, fixtures, configs YAML/JSON e leituras de subprocessos sem o risco de subseleção silenciosa nem o custo proibitivo de rastreamento linha a linha.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O autor Aditya Anchuri é tech lead do time Ruby Infra Platform na Stripe (publicado em 2026-04-09).
- O monorepo Ruby da Stripe tem na ordem de 50M de linhas de código Ruby, ~100.000 arquivos de teste e ~1,2M de unidades de teste; rodar sequencialmente levaria quatro meses; a Stripe roda ~50.000 builds/semana, número em crescimento com adoção de IA acelerando commits.
- O STE roda ~5% da suíte completa na média (mediana de 0,5%; Fig. 1 indica que pelo menos metade dos builds executa <0,5% dos testes), gastando <10% em computação frente a rodar tudo; mudanças típicas rodam algumas centenas de testes em vez de 100.000.
- Análise estática funciona em outras bases da Stripe com fronteiras explícitas, mas falha em Ruby por metaprogramação/despacho dinâmico, ramificação por config/ambiente e entradas não-Ruby (YAML, JSON, templates, fixtures, artefatos gerados), falhando por subseleção perigosa ou superseleção lenta.
- `file_access_interceptor` é uma biblioteca compartilhada C++ construída internamente e carregada via `LD_PRELOAD` que (1) oferece API externa para o runner definir escopos, (2) intercepta syscalls `open` e variantes e (3) propaga `LD_PRELOAD` para processos filhos (analogia a worm/vírus).

**O que inferimos para engenharia:**
- Programação assistida por IA altera a economia de CI de forma não linear: conforme agentes e engenheiros enviam PRs menores e mais frequentes, a seletividade mediana (<0,5%) pesa muito mais que o pior caso porque a frequência de builds multiplica cada minuto economizado.
- Propagar `LD_PRELOAD` através de `execve` exige preservar a variável de ambiente em wrappers de `exec*` (ou proteger contra scripts filhos que limpam `LD_PRELOAD`), caso contrário CLIs auxiliares disparadas por testes viram pontos cegos invisíveis.

*O esqueleto conceitual em C++ de interceptador `LD_PRELOAD` abaixo é uma ilustração pedagógica original do design em três partes do `file_access_interceptor` da Stripe (hook de `open`/`openat`, API de escopo e propagação de `LD_PRELOAD`).*

### Exemplo Prático (Exemplo Criado para Ensino): Interceptador Mínimo de Acesso a Arquivos via LD_PRELOAD com Propagação para Filhos

- **Cenário:** Uma suíte de testes Python ou Ruby lê fixtures YAML e chama um script auxiliar via shell; grafos estáticos de import perdem tanto o YAML quanto os templates lidos pelo script filho.
- **Implementação:** Carregue uma pequena biblioteca C++ com `LD_PRELOAD` que envolve `open`/`openat` via `dlsym(RTLD_NEXT, ...)`, lê o escopo ativo exposto pela API do runner, grava `(escopo, caminho)` em um log por PID e garante a permanência de `LD_PRELOAD` no ambiente de `execve`.

```text
// Conceptual C++ LD_PRELOAD interceptor (illustrative, non-Stripe code)
extern "C" void ste_set_scope(const char* scope); // Called by test runner via FFI

int openat(int dirfd, const char* pathname, int flags, ...) {
  static auto real_openat = reinterpret_cast<decltype(&openat)>(dlsym(RTLD_NEXT, "openat"));
  if (pathname && is_inside_repo(pathname)) {
    append_pid_log(current_scope(), pathname); // Cheap buffered write only
  }
  mode_t mode = 0;
  if (flags & O_CREAT) { va_list ap; va_start(ap, flags); mode = va_arg(ap, mode_t); va_end(ap); }
  return real_openat(dirfd, pathname, flags, mode);
}
// In execve(...) wrapper: preserve LD_PRELOAD=libfile_access_interceptor.so
// so forked/spawned child processes continue attributing opens to current_scope().
```

- **Resultado:** Todo arquivo Ruby, fixture YAML, schema JSON e template lido por subprocesso é registrado automaticamente sob o escopo do teste em execução com custo irrisório de CPU.

### Como Aplicar Passo a Passo

1. Avalie se análise estática já cobre bem sua linguagem (ex.: Go/Rust com grafos modulares estritos); migre para interceptação dinâmica de abertura de arquivos quando metaprogramação, despacho dinâmico ou ativos fora do código dominarem.
2. Implemente uma biblioteca compartilhada fina em `LD_PRELOAD` (Linux) envolvendo `open`, `open64`, `openat` e pontos de entrada relevantes da libc do seu runtime.
3. Exponha uma API C/FFI enxuta (ou hook em memória compartilhada/ambiente) para o test runner sinalizar transições de escopo antes e depois de cada arquivo de teste.
4. Valide a propagação para processos filhos com um teste de integração que faz fork/exec de um subprocesso lendo uma fixture e confirma o mapeamento de volta ao escopo do teste pai.

- **Onde usar:** Grandes monorepos em linguagens dinâmicas (Ruby, Python, Node/JS, PHP) rodando em workers Linux de CI onde os testes dependem fortemente de carregamento dinâmico, configurações, fixtures e subprocessos auxiliares.
- **Quando evitar:** Repositórios pequenos onde a suíte inteira termina em menos de 1–2 minutos, ou projetos estritamente compilados em binário único (ex.: Go/Rust estático sem fixtures em runtime) onde grafos de build como Bazel já dão seletividade estática exata.
- **Verificação:** Execute uma validação em sombra durante 1 semana de commits comparando seleções do STE com execuções completas e meça a taxa de falsos negativos (falhas que escaparam) junto da média e mediana de % de testes executados.

### Trade-Offs

- **Interceptação dinâmica de `open` no SO vs. análise estática de AST/imports?** Análise estática funciona antes da execução e dispensa baseline prévia, mas subseleciona despacho dinâmico, branches por config e fixtures YAML em Ruby; interceptação dinâmica de `open` captura todas as leituras reais com precisão ao custo de manter um índice baseline atualizado e tratar casos sem `open`.
- **Interceptação de arquivo via `LD_PRELOAD` vs. rastreamento de cobertura linha a linha na VM?** Cobertura linha a linha oferece granularidade mais fina (método/linha), mas impõe alto custo de CPU em VMs interpretadas e ainda perde ativos não-Ruby como YAML e templates; interceptação de `open` por arquivo é agnóstica à linguagem, ultrabarata e captura toda leitura da árvore de processos.

### Erros Comuns e Anti-Padrões

- Confiar apenas em grafos estáticos de import em monorepos Ruby/Python, pulando silenciosamente testes quebrados por configs YAML, fixtures ou hooks metaprogramados.
- Interceptar `open` apenas no processo pai do teste sem propagar `LD_PRELOAD` para subprocessos filhos, criando lacunas invisíveis de dependência.

### Conexões no Cérebro

- **[confirms] legacy-code** (working-with-feedback): Confirma o princípio de Feathers de que loops rápidos e seguros de feedback de testes são essenciais para mudanças em alta velocidade — mostrando como a Stripe preserva feedback em minutos mesmo com IA levando a 50.000 builds/semana.
- **[extends] legacy-code** (the-seam-model): Usa ligação dinâmica POSIX (`LD_PRELOAD`) como um Seam limpo em tempo de link para observar toda dependência de arquivo em 50M de linhas Ruby sem modificar código de aplicação.

---

## 2. Performance no Caminho Crítico de Syscall, Escopos Hierárquicos e Casos Extremos sem Open

- **Seção original:** Edge cases with instrumenting open syscalls, Making interception fast & Scopes
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/stripe-selective-test-execution#syscall-hot-path-scopes-and-edge-cases

> **Em linguagem simples:** Interceptar toda syscall `open` só permanece rápido se o hook quase não fizer trabalho — apenas anexar uma linha em um log temporário por processo. Dependências são atribuídas via pilha hierárquica de escopos (raiz `r` -> arquivo de teste) para que arquivos pré-carregados disparem tudo com honestidade, enquanto testes com globbing de diretórios que não dão `open` em arquivos novos são marcados como obrigatórios.

### Teoria Completa e Raciocínio

Interceptar `open` é particularmente poderoso em linguagens interpretadas como Ruby porque todo pedaço de código ou configuração de que o processo depende precisa ser acessado durante seu ciclo de vida em execução. Anchuri contrasta isso explicitamente com linguagens compiladas (exceto ligação dinâmica), nas quais dependências de código-fonte são embutidas estaticamente nos artefatos compilados durante o build e não abertas na execução do teste. Mesmo em Ruby, contudo, a interceptação de `open` tem um ponto cego concreto: testes que usam globbing de diretórios ou descoberta de arquivos podem mudar de comportamento quando um arquivo novo é adicionado sem jamais terem feito `open` nesse arquivo em execuções anteriores. Na Stripe, apenas um conjunto pequeno e limitado de testes tem esse perfil — tipicamente testes de saúde da base de código que fazem linting em vez de verificar comportamento de produção —, então o STE os classifica como 'obrigatórios' (mandatory) e os executa sempre, independentemente do algoritmo de seletividade.

A performance dentro do hook de `open` decide a viabilidade do sistema: testes Ruby na escala da Stripe já consomem CPU massiva, e uma instrumentação pesada anularia os ganhos do STE. A regra de engenharia da Stripe é 'quase não fazer nada dentro de `open`'. No caminho crítico da syscall, o `file_access_interceptor` apenas anexa um registro bruto a um arquivo de log por processo em um diretório temporário — evitando locks, coordenação entre processos, deduplicação ou indexação durante o teste. Todo trabalho caro (agregação, indexação, inversão) ocorre fora do caminho crítico da syscall.

Como o STE seleciona no **nível de arquivo de teste**, a atribuição usa uma **pilha hierárquica de escopos**. Todo processo começa no escopo raiz, rotulado simplesmente como `r`. Quando o test runner faz fork para executar um arquivo de teste específico, ele empilha um novo escopo separado por `//` — por exemplo, `//r/file-/cibot/test/tasks/cancel_build_test.rb`. Ao decidir se um arquivo de teste deve rodar, o STE considera os arquivos abertos no escopo daquele teste E em qualquer escopo pai. Consequentemente, tudo que for aberto no escopo raiz `r` (como `file1` e `file2` na Fig. 3, ou primitivas centrais pré-carregadas pelo runner da Stripe antes do fork para acelerar os testes) torna-se dependência global cuja alteração dispara muitos ou todos os testes. A Stripe encara isso como uma virtude, não um bug: o sistema está sendo honesto sobre dependências globais compartilhadas.

### Princípio e Regra

- **Mantenha o Caminho Crítico Append-Only e Respeite a Herança de Escopos:** Adie toda deduplicação e indexação para fora das syscalls interceptadas usando logs temporários por processo, modele dependências pré-carregadas via escopo raiz `r` e marque testes de descoberta de diretórios como obrigatórios. *(Logs append-only por processo evitam contenção de locks e explosão de CPU, escopos hierárquicos garantem zero omissões em código pré-carregado e tags obrigatórias fecham com clareza a lacuna de globbing.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Observar `open` funciona em Ruby interpretado porque toda dependência de código/config é acessada no ciclo de vida do processo, diferente de linguagens compiladas (salvo link dinâmico) onde dependências são compiladas no artefato durante o build.
- Caso extremo: testes de globbing de diretórios / descoberta de arquivos mudam de comportamento ao adicionar um arquivo novo sem sinal prévio de `open`; na Stripe são poucos testes (geralmente saúde de código/linting), marcados como obrigatórios (`mandatory`).
- Design de caminho crítico: dentro do `open` interceptado, apenas anexar um registro em um arquivo por processo sob um diretório temporário; todo trabalho caro (agregação, indexação, inversão) fica fora do caminho crítico.
- Granularidade de seleção no nível de arquivo de teste via pilha de escopos: todo processo inicia no escopo raiz `r`; ao fazer fork para um arquivo de teste, empilha escopo separado por `//` (ex.: `//r/file-/cibot/test/tasks/cancel_build_test.rb`).
- Escopos são hierárquicos (escopo de teste herda escopos pais); arquivos abertos no escopo raiz (como primitivas pré-carregadas do runner, ou `file1`/`file2` na Fig. 3 vs `file3`/`file4` em escopos de teste) viram dependências globais disparando muitos/todos os testes — tratado explicitamente como virtude, não bug.

**O que inferimos para engenharia:**
- A distância entre a mediana de 0,5% e a média de ~5% de seleção na Stripe (Fig. 1) é explicada diretamente pelo acoplamento no escopo raiz: a maioria dos commits toca módulos folha (<0,5% dos testes), enquanto edições ocasionais em primitivas pré-carregadas do escopo raiz disparam ~100% dos testes e puxam a média semanal para 4%–11%.
- Monitorar o crescimento de arquivos abertos no escopo raiz funciona também como métrica arquitetural: enxugar arquivos desnecessários do pré-carregamento do runner reduz imediatamente o custo médio de CI em todos os 50.000 builds semanais.

*O rastro da pilha de escopos e o blueprint de auditoria de escopo raiz abaixo são um exemplo prático original ilustrando a hierarquia `//r/file-...` e a separação de testes obrigatórios da Stripe.*

### Exemplo Prático (Exemplo Criado para Ensino): Atribuição Hierárquica de Escopos e Auditoria de Raio de Impacto do Escopo Raiz

- **Cenário:** Sua média semanal de testes selecionados sobe de 5% para 12% mesmo com a mediana em 0,5%, e um novo arquivo de regra em `config/rules/` não disparou o teste de saúde do repositório.
- **Implementação:** Inspecione os logs brutos por processo para ver qual novo `require` entrou no escopo raiz `r` antes do fork, mova helpers não universais para carregamentos sob demanda nos testes e marque o teste de globbing como `mandatory: true`.

```text
# Raw per-process temp log (/tmp/ste/pid_48291.log)
//r	lib/core/boot_primitives.rb
//r	lib/core/test_harness.rb
//r/file-/cibot/test/tasks/cancel_build_test.rb	lib/cibot/tasks/cancel_build.rb
//r/file-/cibot/test/tasks/cancel_build_test.rb	fixtures/cibot/build_payload.json

# Attribution resolution:
# cancel_build_test.rb depends on:
#   {boot_primitives.rb, test_harness.rb} (inherited from //r)
#   U {cancel_build.rb, build_payload.json} (own scope)
#
# Guardrail manifest (mandatory_tests.yml):
# - test/codebase_health/rules_glob_lint_test.rb  # uses Dir.glob('config/rules/*.yml')
```

- **Resultado:** Editar `cancel_build.rb` roda só seus testes (<0,5%), editar `boot_primitives.rb` dispara com segurança a suíte inteira e adicionar um arquivo em `config/rules/` é sempre capturado pelo teste obrigatório.

### Como Aplicar Passo a Passo

1. Grave registros interceptados de `open` estritamente como linhas append-only em arquivos por PID no disco temporário local (ex.: `/tmp/ste/<pid>.log`), com zero contenção de mutex ou parsing pesado no caminho crítico.
2. Estruture escopos hierarquicamente começando na raiz `r` e empilhando `//r/file-<caminho>` no fork do runner para que toda dependência pré-carregada seja herdada naturalmente.
3. Audite a base buscando `Dir.glob`, `Find.find`, `readdir` ou varreduras de diretório dentro de testes; registre esses testes em uma lista explícita de obrigatórios (`mandatory`).
4. Monitore semanalmente o conjunto de arquivos gravados no escopo raiz `r` para evitar que pré-carregamentos acidentais inflem o tamanho médio dos builds.

- **Onde usar:** Test runners com fork que pré-carregam primitivas compartilhadas de framework (Rails/Ruby, pytest-xdist, workers Jest/Node) e executam milhares de arquivos por build.
- **Quando evitar:** Testes unitários em linguagens compiladas cujos arquivos-fonte nunca são abertos em runtime (prefira arquivos `.d` do compilador ou grafos de ação do Bazel), ou suítes multithread dentro do mesmo processo sem isolamento de escopo entre testes.
- **Verificação:** Meça o tempo de CPU dos testes com e sem `LD_PRELOAD` ativo (confirmando overhead mínimo) e valide que modificar um arquivo pré-carregado no escopo raiz seleciona 100% dos escopos de teste filhos.

### Trade-Offs

- **Granularidade de escopo por arquivo de teste vs. por caso de teste individual?** Escopos por arquivo de teste alinham-se perfeitamente aos forks de processo, simplificam a pilha de escopos e reduzem drasticamente a cardinalidade do índice (100k arquivos vs 1,2M de unidades), já entregando mediana de 0,5%.
- **Permitir que edições no escopo raiz disparem toda a suíte vs. excluir manualmente arquivos pré-carregados?** Filtrar manualmente dependências do escopo raiz cria fugas silenciosas quando primitivas compartilhadas quebram; respeitar a herança do escopo raiz troca execuções completas ocasionais por honestidade e segurança, incentivando times a manter o pré-carregamento enxuto.

### Erros Comuns e Anti-Padrões

- Executar canonicalização pesada de caminhos, mapas de deduplicação ou chamadas de rede diretamente dentro do caminho crítico da syscall `open` interceptada.
- Ignorar testes com `Dir.glob` / descoberta de diretórios assumindo que interceptar `open` detecta arquivos recém-criados que não existiam na execução de baseline.

### Conexões no Cérebro

- **[confirms] philosophy-design** (designing-for-performance): Exemplifica o princípio de design de caminho crítico de Ousterhout: remova tudo que não é essencial do caminho quente (syscall `open`) e mova o trabalho pesado para fora dele.
- **[confirms] fundamentos-arq** (modularity): O raio de impacto do escopo raiz torna visível o acoplamento aferente oculto: cada arquivo pré-carregado globalmente em `r` aumenta o fan-out de mudança nos 100.000 arquivos de teste.

---

## 3. Agregação Distribuída de Logs e Índice de Seleção em Roaring Bitmaps de 3 Bilhões de Pontos

- **Seção original:** Going from raw logs to a compact selection index & Selecting tests for a new build
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/stripe-selective-test-execution#roaring-bitmap-index-and-distributed-pipeline

> **Em linguagem simples:** Logs por processo não servem para nada até serem invertidos em escala. O agendador de builds da Stripe recebe logs indexados dos workers paralelos, inverte-os em um roaring bitmap global `arquivo -> testes impactados` com ~3 bilhões de pontos, envia o artefato para o S3 junto de um inventário completo de arquivos e faz a seleção em tempo de build via uniões ultrarrápidas de bitmaps.

### Teoria Completa e Raciocínio

Transformar logs brutos `arquivo aberto -> escopo` em decisões subsegundo no início do build segue um pipeline distribuído em cinco etapas. (1) Os testes rodam sob um script wrapper que habilita rastreamento e interceptação `LD_PRELOAD`. (2) Cada processo gera logs locais `arquivo aberto -> escopo`. (3) Conforme os workers enviam resultados de testes ao **agendador de builds (build scheduler)** — um processo sidecar responsável por distribuir todos os testes pelos workers massivamente paralelos —, o ferramental do worker lê os logs de arquivos abertos e transmite representações indexadas upstream. (4) O agendador agrega e inverte os fluxos em um mapa global `arquivo aberto -> escopos` chamado **índice de seleção (selection index)**. (5) Ao final do build, o agendador grava o índice compacto (mostrado explicitamente na Fig. 4 como `Aggregate -> Upload opened files data to S3`) para alimentar builds futuros.

Junto com o índice de seleção, o agendador mantém um **inventário de arquivos (file inventory)** listando o conjunto atual de arquivos da árvore de código — abrangendo **não apenas arquivos rastreados no git, mas também artefatos gerados** antes da execução dos testes. Cada arquivo do inventário recebe um índice numérico global naquele build, eliminando strings longas de caminho de dentro do grafo invertido.

Para armazenar e consultar aproximadamente **três bilhões (3B) de pontos de dados** com alta performance, a Stripe codifica o índice de seleção com **roaring bitmaps**: cada chave é o índice numérico global de um arquivo no inventário, e cada valor é um roaring bitmap com os índices numéricos dos arquivos de teste que devem rodar caso aquele arquivo mude. Bitmaps são ideais porque combinar testes impactados por dezenas ou centenas de arquivos alterados vira uma operação bit a bit de união (OR) ou interseção sobre conjuntos comprimidos de inteiros. No início de um novo build, a seleção executa quatro passos diretos: (1) identificar arquivos alterados (incluindo gerados); (2) traduzir caminhos alterados em índices numéricos do inventário; (3) fazer a união dos roaring bitmaps de testes impactados; e (4) aplicar regras de segurança e ergonomia ('casos especiais').

### Princípio e Regra

- **Converta Caminhos em Inteiros e Armazene Dependências Invertidas em Roaring Bitmaps:** Atribua um ID numérico de inventário a cada arquivo do repositório e artefato gerado e codifique o grafo invertido `file_id -> test_file_ids` em roaring bitmaps para que consultas de impacto multiarquivo rodem como uniões comprimidas de conjuntos. *(JSON com strings ou listas ingênuas de arestas explodem em memória e latência na casa dos bilhões de arestas, enquanto roaring bitmaps comprimem tanto dependências esparsas quanto conjuntos densos de escopo raiz com uniões em velocidade de SIMD.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Pipeline de 5 etapas: (1) script wrapper ativa rastreamento/interceptação; (2) logs por processo `arquivo aberto -> escopo`; (3) workers enviam resultados de testes e representações indexadas de arquivos abertos ao sidecar agendador de builds; (4) agendador agrega e inverte no 'selection index' global `arquivo aberto -> escopos`; (5) grava o índice compacto ao final (Fig. 4 rotula explicitamente `Aggregate -> Upload opened files data to S3`).
- O agendador mantém ainda um 'file inventory' da árvore do repositório contendo tanto código versionado no git quanto artefatos gerados.
- O índice de seleção usa roaring bitmaps: chave = índice numérico global do arquivo no inventário; valor = bitmap de índices dos arquivos de teste a rodar se o arquivo mudar; suporta união/interseção rápidas em aproximadamente três bilhões (3B) de pontos de dados.
- Seleção em 4 passos no build: (1) detectar arquivos alterados (incluindo gerados); (2) traduzir arquivos alterados em índices; (3) fazer união dos bitmaps de testes impactados; (4) aplicar regras de segurança e ergonomia ('casos especiais').

**O que inferimos para engenharia:**
- Roaring bitmaps brilham aqui justamente porque a distribuição de graus do STE é bimodal: arquivos folha impactam poucos testes (armazenados como arrays esparsos de 16 bits nos contêineres Roaring), enquanto arquivos de escopo raiz impactam ~100.000 testes (armazenados como bitsets densos ou runs comprimidos).
- Pegar carona no fluxo existente de resultados de teste dos workers para o agendador evita manter um cluster separado de telemetria e garante integridade do índice quando o build termina.

*O pseudocódigo em Python de consulta em roaring bitmaps abaixo é um exemplo prático original ilustrando o algoritmo de busca e união em 4 passos da Stripe.*

### Exemplo Prático (Exemplo Criado para Ensino): Consulta de Impacto Multiarquivo com União de Roaring Bitmaps

- **Cenário:** Um PR altera 42 arquivos Ruby e 6 arquivos gerados de protobuf/schema; o agendador precisa calcular o conjunto exato de arquivos de teste impactados a partir de um índice de 3 bilhões de arestas em milissegundos.
- **Implementação:** Mapeie cada caminho alterado para seu `file_id` numérico no inventário baseline, faça OR bit a bit nos roaring bitmaps correspondentes, decodifique os IDs de volta para caminhos de teste e una os conjuntos de guardrails.

```text
from pyroaring import BitMap  # Illustrative example of Roaring Bitmap union

def select_tests(changed_paths, path_to_file_id, selection_index, test_id_to_path,
                 prev_failed_tests, mandatory_tests):
    impacted_ids = BitMap()
    for path in changed_paths:
        file_id = path_to_file_id.get(path)
        if file_id is not None and file_id in selection_index:
            impacted_ids |= selection_index[file_id]  # Fast roaring union

    selected = {test_id_to_path[tid] for tid in impacted_ids}
    # Step 4: Apply safety & ergonomics guardrails
    selected |= set(prev_failed_tests)
    selected |= set(mandatory_tests)
    return sorted(selected)
```

- **Resultado:** O cálculo de impacto sobre dezenas de arquivos alterados termina em milissegundos com artefatos compactos fáceis de baixar do S3.

### Como Aplicar Passo a Passo

1. Inicie os workers de teste via um wrapper que configura `LD_PRELOAD` e direciona logs por processo para um diretório temporário do job.
2. Faça os workers compactarem/indexarem logs locais contra um dicionário e transmitirem ao agendador junto dos resultados de teste.
3. No agendador, inverta `(escopo_teste -> arquivos_abertos)` em `(file_id -> RoaringBitmap<test_file_id>)` usando um inventário global cobrindo arquivos versionados e gerados.
4. Envie o índice serializado em roaring bitmaps e o inventário atomicamente para object storage (ex.: S3) somente após concluir a agregação do build.

- **Onde usar:** Arquiteturas distribuídas de CI com dezenas a milhares de workers paralelos e milhões a bilhões de arestas de dependência entre arquivos e testes.
- **Quando evitar:** Pipelines de CI em máquina única com <500 arquivos de teste onde uma tabela SQLite simples ou mapa JSON ocupa <1 MB e já resolve em milissegundos.
- **Verificação:** Valide a integridade de ponta a ponta comparando logs brutos de um build amostral com o roaring bitmap desserializado do S3, confirmando zero arestas perdidas e latência de união subsegundo.

### Trade-Offs

- **Roaring bitmaps em object storage (S3) vs. consultar banco relacional/grafo ao vivo por arquivo alterado?** Consultas ao vivo por arquivo geram forte amplificação de leitura em 50.000 builds semanais e PRs grandes; snapshots imutáveis de roaring bitmaps no S3 têm ótimo cache, evitam picos no banco e executam uniões localmente em memória.
- **Agregar no sidecar agendador de builds vs. pós-processar logs brutos em um job batch separado?** Transmitir ao agendador produz um índice atualizado imediatamente ao fim do build (minimizando defasagem de baseline para o commit seguinte), ao custo de orçamento extra de memória/CPU no nó agendador.

### Erros Comuns e Anti-Padrões

- Armazenar 3 bilhões de pares de strings `(caminho_arquivo, caminho_teste)` em JSON ou CSV sem compressão, transformando o download e parsing do índice em um gargalo de vários minutos.
- Construir o inventário de arquivos estritamente a partir de `git ls-files`, omitindo silenciosamente código gerado e artefatos da indexação numérica.

### Conexões no Cérebro

- **[confirms] philosophy-design** (designing-for-performance): Mostra como escolher a estrutura de dados certa (roaring bitmaps sobre IDs numéricos) resolve com elegância um problema de 3 bilhões de arestas em vez de jogar hardware sobre formatos ingênuos.
- **[updates] legacy-code** (takes-forever-build-dependencies): Atualiza as estratégias de redução de dependências de build de Feathers para grandes monorepos dinâmicos usando grafos invertidos em roaring bitmaps para cortar mais de 90% do trabalho executado.

---

## 4. Detecção de Mudanças por Conteúdo com hashdeep e Guardrails Pragmáticos de Segurança

- **Seção original:** Detecting file changes with hashdeep & Special cases
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/stripe-selective-test-execution#hashdeep-change-detection-and-guardrails

> **Em linguagem simples:** `git diff` sozinho perde arquivos gerados por código antes dos testes rodarem. A Stripe executa `hashdeep` em paralelo sobre toda a árvore de trabalho para comparar hashes contra o inventário do build baseline e aplica três guardrails pragmáticos: sempre reexecutar falhas anteriores, sempre rodar testes obrigatórios de globbing e entregar a lista de arquivos alterados para linters como RuboCop e YAML lint.

### Teoria Completa e Raciocínio

Uma armadilha sutil em seleção de testes em monorepos é assumir que `git diff` enumera todas as entradas modificadas. No monorepo da Stripe, etapas de geração de código rodam após o checkout e antes dos testes — logo, alterar um schema, template ou gerador pode modificar arquivos gerados que não estão commitados no git. Para detectar mudanças de forma uniforme tanto no código versionado quanto nos artefatos gerados, a Stripe usa **`hashdeep`**, um utilitário paralelizado de cálculo de hashes. Cada build produz um **inventário de arquivos** associando cada caminho ao seu hash de conteúdo (por exemplo: `9d27e374ddab7b5af150ebaa203d180d,/path/to/file1.rb`). Ao iniciar um novo build, a Stripe calcula primeiro o inventário atual e compara seus hashes com o inventário do build baseline anterior para descobrir exatamente quais arquivos mudaram.

Mesmo com detecção exata por conteúdo e um índice de 3 bilhões de pontos, executar ingenuamente *apenas* os testes correlacionados aos arquivos alterados provoca regressões graves de segurança e experiência do desenvolvedor. Por isso, a Stripe empilha três guardrails operacionais explícitos ('casos especiais') sobre a união de bitmaps:

Primeiro, **sempre reexecutar testes que falharam anteriormente**: se um teste quebrou no build anterior de uma branch, o engenheiro espera que a falha continue aparecendo até ser corrigida — mesmo que o commit seguinte tenha mexido em outro arquivo. Segundo, **sempre rodar testes obrigatórios de globbing de diretório e descoberta de arquivos**: como adicionar um arquivo novo muda o resultado do glob sem nenhum sinal prévio de `open` naquele caminho, esses testes de saúde da base ignoram a seletividade. Terceiro, **integração seletiva com linters**: ferramentas como **RuboCop** ou **linters de YAML** acabariam varrendo o repositório inteiro de 50M de linhas; o STE trata esses casos passando explicitamente a lista de arquivos alterados para que façam lint seletivo.

### Princípio e Regra

- **Faça Hash do Workspace Pós-Codegen e Codifique Guardrails Cotidianos de CI Explicitamente:** Calcule hashes de conteúdo sobre o workspace pós-codegen (não apenas `git diff`) e empilhe explicitamente persistência de falhas anteriores, testes obrigatórios de descoberta e linting por arquivos alterados em toda execução seletiva. *(Hash de conteúdo captura mutações invisíveis de geração de código, enquanto guardrails explícitos protegem tanto a correção (novos arquivos, falhas prévias) quanto a ergonomia (linting seletivo rápido) frente às expectativas reais dos engenheiros.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A Stripe usa `hashdeep`, utilitário paralelizado de cálculo de hashes, para detectar mudanças entre o commit atual e o commit baseline associado aos dados do STE.
- Usar apenas `git` não basta porque a Stripe rastreia tanto código commitado quanto código gerado por etapas de codegen antes dos testes rodarem.
- O inventário lista hashes e caminhos (`9d27e374ddab7b5af150ebaa203d180d,/path/to/file1.rb`, `bb5a16e1ba70ab96a2d84e1d43c2cb3d,/path/to/file2.rb`, `f87fdb23e667f0f055af660aadac4c60,/path/to/file3.rb`); novos builds calculam o inventário atual primeiro e comparam contra o inventário de um build anterior.
- Três guardrails explícitos: (1) sempre reexecutar testes que falharam antes (usuários esperam falhas persistentes até correção); (2) sempre rodar testes de globbing/descoberta de arquivos como obrigatórios; (3) tratamento especial para linters (RuboCop ou YAML lint) passando arquivos alterados para fazerem lint seletivo sem varrer o repo inteiro.

**O que inferimos para engenharia:**
- Reexecutar testes que falharam antes é duplamente vital para agentes de código de IA: se um CI seletivo ficar falsamente verde num segundo commit que não tocou no arquivo quebrado, um agente autônomo interpretará o verde imediato como permissão para dar merge em código quebrado.
- Comparar hashes de conteúdo em vez de `mtime` do sistema de arquivos evita invalidações falsas em massa toda vez que geradores de código reescrevem arquivos idênticos com timestamps novos.

*O trecho de diff pós-codegen com `hashdeep` e invocação seletiva de linter abaixo é um exemplo prático original adaptando o formato CSV de inventário e os três guardrails da Stripe.*

### Exemplo Prático (Exemplo Criado para Ensino): Diff de Inventário Pós-Codegen com hashdeep e Despacho Seletivo do RuboCop

- **Cenário:** Um commit edita `schemas/invoice.proto`, que regenera `gen/ruby/invoice_pb.rb` (ignorado pelo git); enquanto isso, `test/billing/tax_test.rb` falhou no commit anterior do mesmo PR.
- **Implementação:** Rode o codegen primeiro, gere o hash de todo o workspace com `hashdeep`, compare contra o inventário baseline para pegar tanto o `.proto` quanto o `_pb.rb` gerado, una os testes impactados com `tax_test.rb` e testes obrigatórios e passe só os `.rb`/`.yml` alterados ao RuboCop/YAML lint.

```text
# 1. Run pre-test code generation
bin/codegen --all

# 2. Compute parallel content-hash inventory (git-tracked + generated files)
hashdeep -r -l -c md5 lib/ app/ config/ gen/ test/ \
  | awk -F',' '!/^#/ && NF>=3 {print $2 "," $3}' | sort -t',' -k2 > current_inventory.csv

# 3. Diff against STE base inventory (detects mutated gen/ruby/invoice_pb.rb)
python3 scripts/diff_inventory.py base_inventory.csv current_inventory.csv > changed_files.txt

# 4. Selective linting instead of repo-wide 50M-line scan
grep '\.rb$' changed_files.txt | xargs -r bundle exec rubocop --force-exclusion
grep -E '\.ya?ml$' changed_files.txt | xargs -r yamllint
```

- **Resultado:** Consumidores do protobuf gerado são testados com segurança mesmo com `_pb.rb` fora do git, a falha anterior do PR segue visível até ser corrigida e o RuboCop termina em segundos em vez de varrer 50M de linhas.

### Como Aplicar Passo a Passo

1. Execute todas as etapas de geração de código antes de calcular o inventário de arquivos do workspace para incluir artefatos gerados na comparação de hashes.
2. Use um calculador paralelizado de hash de conteúdo (`hashdeep`, `b3sum` ou equivalente) para produzir inventários determinísticos `(hash, caminho)` e compará-los contra o inventário baseline.
3. Persista os arquivos de teste que falharam no build anterior de cada branch/PR e una-os incondicionalmente à próxima seleção até passarem.
4. Desacople linters estáticos (RuboCop, ESLint, YAML lint) da seleção genérica passando explicitamente a lista `changed_files` (mantendo lint amplo se a configuração do linter mudar).

- **Onde usar:** Qualquer monorepo com geração de código pré-teste (protobufs, GraphQL, Thrift, OpenAPI, RBIs do Sorbet), fluxos iterativos de PR e suítes de linting em todo o repositório.
- **Quando evitar:** Repositórios puramente estáticos com zero geração de código onde `git diff --name-only` é comprovadamente completo — ainda assim, os três guardrails (falhas prévias, testes obrigatórios de glob e linting seletivo) continuam valiosos.
- **Verificação:** Teste os quatro casos no CI: (1) altere um arquivo gerado fora do git e confirme que testes dependentes rodam; (2) faça um commit não relacionado num PR vermelho e valide que o teste que falhou ainda roda; (3) adicione um arquivo em diretório com glob e valide o teste obrigatório; (4) confirme que o RuboCop inspeciona apenas arquivos alterados.

### Trade-Offs

- **Hashing de conteúdo em todo o workspace com `hashdeep` vs. `git diff` rápido?** `git diff` roda em milissegundos, mas perde todo arquivo gerado ignorado pelo git; `hashdeep` paralelo adiciona um pequeno custo inicial de hashing em troca de visibilidade completa sobre código versionado e gerado.
- **Tratar linters como caso especial com lista de arquivos alterados vs. tratá-los como testes comuns do STE?** Como testes comuns, linters abrem todos os arquivos do repo e acabariam rodando em todo commit ou varrendo 50M de linhas; despacho explícito por arquivos alterados exige um pequeno gancho por linter, mas elimina enorme desperdício de CPU.

### Erros Comuns e Anti-Padrões

- Calcular arquivos alterados apenas com `git diff` em um repositório com codegen pré-teste, deixando passar regressões em clientes ou schemas gerados.
- Descartar testes que falharam antes na próxima rodada de CI da mesma branch, criando 'builds verdes fantasmas' que enganam engenheiros e filas de merge.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (pragmatic-projects): Reforça o Cap. 9 de PRAG sobre automação de CI implacável e confiável: pipelines de teste nunca devem produzir sinais verdes enganosos quando falhas prévias ou código gerado estão quebrados.
- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Mostra como fitness functions automatizadas (linting, checagens de saúde de código) continuam rápidas na escala de 50M linhas separando checagens obrigatórias de descoberta de diretórios de linters seletivos por arquivos alterados.

---

## 5. MongoDB + Monotonic Revision IDs para Baselines STE Reprodutíveis em Consulta Única

- **Seção original:** Making it reliable at scale & Wrapping up
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/stripe-selective-test-execution#monotonic-revision-ids-and-reproducible-baselines

> **Em linguagem simples:** Com 50.000 builds por semana, garimpar o histórico git para achar um índice baseline utilizável é lento e instável. A Stripe persiste metadados de builds concluídos no MongoDB ordenados por Monotonic Revision IDs (MRIs), onde ancestralidade implica `MRI(A) < MRI(B)`, permitindo que cada build escolha sua 'STE base' exata em uma única consulta rápida — tornando a seleção confiável e deterministicamente reprodutível.

### Teoria Completa e Raciocínio

Um algoritmo de seleção de testes só é tão confiável quanto sua capacidade de buscar um dataset baseline recente e coerente com rapidez no início de cada build. Percorrer histórico de commits git e sondar buckets de armazenamento entre builds concorrentes transforma a inicialização do CI em uma cadeia lenta e frágil de descoberta em múltiplas etapas. A Stripe elimina essa fragilidade persistindo o estado de conclusão e os metadados do STE em um banco de dados — internamente **MongoDB**.

Para ordenar os datasets de build sem precisar consultar o histórico git durante o início do build, a Stripe usa uma primitiva interna chamada **Monotonic Revision IDs (MRIs)**: identificadores estritamente crescentes com a invariante de que ancestralidade implica ordenação numérica — se o commit `A` é ancestral do commit `B`, então `MRI(A) < MRI(B)`. No início de um novo build, o STE executa uma única consulta rápida no MongoDB indexada por MRI para encontrar o(s) dataset(s) STE concluído(s) mais recente(s) necessários para a seleção. A Stripe chama o build correspondente a esse dataset escolhido de **'STE base'**. Como ilustra a Fig. 5, builds concorrentes para os commits `Head` e `M2` podem ambos usar de forma limpa e imediata os metadados de baseline concluídos de um commit ancestral anterior `M1` cujo build terminou antes de eles iniciarem.

Essa arquitetura de consulta única entrega duas propriedades operacionais decisivas: (1) **confiabilidade e performance** — a seleção não depende de descoberta lenta e propensa a falhas em múltiplas etapas no início do build; e (2) **reprodutibilidade** — 'qual baseline foi selecionada?' torna-se uma entrada explícita e depurável, permitindo reexecutar com a mesma STE base e reproduzir deterministicamente a decisão de seleção. Ao encerrar, Anchuri destaca que toda a estratégia se aplica a qualquer linguagem igualmente flexível por meio de quatro padrões duradouros: escolher um sinal robusto ao dinamismo (acesso a arquivos), implementar na fronteira eficiente (syscall/I/O, não linha a linha), armazenar e servir dados de modo escalável (consulta única, ordenação monotônica, baselines reprodutíveis) e empilhar guardrails pragmáticos para casos reais do dia a dia.

### Princípio e Regra

- **Desacople a Busca de Baseline do Histórico Git via Monotonic Revision IDs:** Indexe baselines concluídas de seleção em um banco de metadados usando IDs de revisão estritamente crescentes que preservam ancestralidade (`MRI(A) < MRI(B)`) e registre o ID da baseline em todo build para replay determinístico. *(Uma única consulta por faixa indexada elimina sondagens frágeis em git e object store sob tráfego concorrente de CI e transforma bugs misteriosos de seleção em replays determinísticos contra uma baseline fixada.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O STE persiste estado de conclusão e metadados de build em um banco de dados (internamente MongoDB).
- Ordena dados de build usando Monotonic Revision IDs (MRIs): identificadores estritamente crescentes onde ancestralidade de commit implica ordenação (`se A é ancestral de B, então MRI(A) < MRI(B)`), dispensando consultar histórico git durante o build.
- A Fig. 5 ilustra builds dos commits `Head` e `M2` alimentados por metadados de baseline do commit anterior `M1` cujo build concluiu antes de eles começarem.
- No início do build, uma única consulta rápida no banco por MRI localiza o(s) dataset(s) STE concluído(s) mais recente(s); o build correspondente é chamado de 'STE base'.
- Dois benefícios: (1) confiabilidade e performance (evita descoberta lenta e frágil em múltiplas etapas no início do build); (2) reprodutibilidade ('Qual baseline foi selecionada?' vira entrada depurável permitindo reexecuções determinísticas).
- Conclusão: a estratégia vale para qualquer linguagem dinâmica via 4 padrões — (1) sinal robusto ao dinamismo (acesso a arquivos), (2) fronteira eficiente (syscall/I/O, não linha a linha), (3) armazenamento/entrega escalável (consulta única, ordenação monotônica, baselines reprodutíveis) e (4) guardrails pragmáticos para casos cotidianos.

**O que inferimos para engenharia:**
- Como `MRI(A) < MRI(B)` vale sobre a ancestralidade da linha principal (e merges concorrentes podem concluir fora de ordem), registrar explicitamente `ste_base_build_id` + `s3_index_uri` + `s3_inventory_uri` na telemetria do build é essencial para que um engenheiro investigando um teste perdido consiga repetir a baseline exata dias depois.
- Quando builds da branch principal falham ou atrasam, limitar a defasagem máxima de MRI (por exemplo, recuar para suíte completa se a STE base mais recente tiver mais de N commits ou K horas) evita deriva silenciosa após uma queda prolongada do CI.

*O schema MongoDB e a consulta única `find_ste_base` abaixo são um exemplo prático original ilustrando a ordenação por MRI, seleção da `STE base` e CLI de replay determinístico da Stripe.*

### Exemplo Prático (Exemplo Criado para Ensino): Busca de STE Base em Consulta Única no MongoDB via Monotonic Revision IDs

- **Cenário:** O commit M2 e a branch Head iniciam o CI simultaneamente enquanto o build pai de M2 ainda está rodando, mas o ancestral M1 (MRI 104218) já concluiu o upload do índice de seleção e do inventário de arquivos.
- **Implementação:** Indexe documentos de baseline concluídos por `(branch, status, mri: -1)` no MongoDB; consulte `mri <= target_base_mri` com `limit(1)` para escolher M1 em uma única ida ao banco e grave `ste_base_build_id` para que qualquer pessoa rode `--ste-base=<build_id>` e reproduza a seleção.

```text
// MongoDB compound index on ste_baselines:
// db.ste_baselines.createIndex({ branch: 1, status: 1, mri: -1 })

// Single fast query at build start (zero git-log traversal):
const steBase = await db.ste_baselines.findOne(
  {
    branch: "master",
    status: "COMPLETED",
    mri: { $lte: currentCommitBaseMRI } // Ancestry invariant: MRI(ancestor) < MRI(child)
  },
  { sort: { mri: -1 } }
);

// Record steBase.build_id in build metadata for deterministic debugging:
// $ ste-select --commit=HEAD --ste-base=build_m1_104218 --dry-run
```

- **Resultado:** Tanto M2 quanto Head vinculam-se imediatamente ao dataset coerente de M1 em uma única consulta indexada, e qualquer seleção inesperada pode ser reproduzida deterministicamente usando `--ste-base`.

### Como Aplicar Passo a Passo

1. Atribua um Monotonic Revision ID estritamente crescente (ex.: número sequencial linear da fila de merge ou generation number do grafo de commits) a todo commit da branch principal.
2. Grave o registro de conclusão em um banco de metadados (MongoDB, Postgres, DynamoDB) somente *após* o upload durável tanto do índice em roaring bitmaps quanto do inventário de arquivos para o object storage.
3. Consulte a baseline concluída mais recente com `mri <= merge_base_mri` em uma única consulta indexada no início do CI, recuando com segurança para a suíte completa se não houver baseline recente.
4. Persista o ID do build `ste_base` nos logs do CI e exponha uma flag `--ste-base=<id>` para que engenheiros possam reproduzir e depurar decisões de seleção deterministicamente.

- **Onde usar:** Frotas de CI de alta concorrência (milhares a dezenas de milhares de builds por semana) com múltiplos commits em andamento simultaneamente e exigência de depuração determinística da seleção.
- **Quando evitar:** Repositórios de baixa frequência com poucos builds sequenciais por dia onde apontar simplesmente para `latest-main-index` nos artefatos de CI não gera condições de corrida.
- **Verificação:** Confirme que disparar dois builds concorrentes enquanto um build intermediário da main ainda roda faz ambos selecionarem o MRI concluído anterior em uma única consulta <50ms, e valide que `--ste-base=<id>` reproduz exatamente a mesma lista de testes.

### Trade-Offs

- **Banco de metadados + Monotonic Revision IDs vs. percorrer histórico git sondando chaves no S3?** Percorrer histórico git evita manter um banco de metadados, mas transforma o início de todo build em sondagens N+1 de latência variável que quebram em clones rasos e falhas concorrentes; MongoDB + MRI exige infraestrutura mínima e garante busca O(1) e replay determinístico.
- **Usar o ancestral concluído mais recente (`M1`) vs. esperar o build do pai imediato (`M2`) terminar?** Usar `M1` permite que `Head` comece imediatamente sem fila de espera (ao pequeno custo de comparar contra um inventário levemente mais antigo); esperar `M2` serializaria os builds de CI e destruiria a velocidade do time.

### Erros Comuns e Anti-Padrões

- Marcar uma baseline como 'pronta' no banco antes de concluir o upload do índice roaring bitmap e do inventário no S3, causando falhas em cascata na inicialização dos builds.
- Deixar de registrar qual commit/build baseline alimentou uma execução seletiva, tornando impossível reproduzir postmortems de regressões que escaparam.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (discerning-coupling): Desacopla a seleção de testes em tempo de build da travessia do grafo git ao introduzir um contrato explícito de metadados por ID monotônico entre builds concluídos e novos builds.
- **[confirms] pragmatic-programmer** (the-basic-tools): Demonstra o foco de O Programador Pragmático em ferramentas determinísticas e reprodutíveis: fixar a `STE base` exata transforma comportamento distribuído de CI em um comando repetível.

---

## Diagramas e Modelos Visuais

### Fig. 1 (Inspected Chart — Test selectivity at Stripe) — Distribuição Semanal de Seletividade: Média de ~5% vs. Mediana de <0,5%

- **O que mostra:** Um gráfico de barras de 26 semanas intitulado 'Test selectivity at Stripe' plotando a porcentagem média de testes executados por build (eixo Y de 0% a 12%) por semana: as médias semanais oscilam entre ~3,2% e um pico de ~11,3% no meio da série antes de estabilizar em ~4,3%–5,0%, mantendo média geral de ~5% enquanto a mediana fica abaixo de 0,5%.
- **Como ler:** Compare a altura das barras (média semanal, ~5% no geral) com a linha de referência da mediana (<0,5%): pelo menos metade dos builds roda apenas algumas centenas de testes (<0,5% dos 100.000 arquivos), enquanto edições ocasionais em primitivas pré-carregadas do escopo raiz disparam a suíte inteira e puxam a média semanal para 4%–11%.
- **Insight central:** A distância de 10× entre a média (~5%) e a mediana (0,5%) prova que mudanças folha ficam isoladas em fatias mínimas enquanto mudanças ocasionais no escopo raiz disparam execuções amplas com honestidade — resultando em <10% do custo computacional total.

```text
Avg % tests run by builds (Stripe ~26-week trend)
12% |                            #
10% |                       #    #
 8% |                 #  #  #  # #        #  #
 6% | #  #  #        #  #  #  # #     #  #  #  #
 4% | #  #  #  #  #  #  #  #  # #  #  #  #  #  #  #  #  #  #  #  #  <-- ~5% Mean
 2% | #  #  #  #  #  #  #  #  # #  #  #  #  #  #  #  #  #  #  #  #
 0% +-------------------------------------------------------------
     |<================ Weeks (~3.2% to ~11.3%) ================>|
     .... Median < 0.5% (at least half of builds run a few hundred of 100k test files)
```

### Fig. 4 + Fig. 5 (Inspected Architecture — Distributed Build, S3 Index & MongoDB MRI) — Arquitetura Distribuída Ponta a Ponta do STE da Stripe: Índice Roaring Bitmap e Consulta MRI

- **O que mostra:** Como o Build Scheduler distribui testes para Workers paralelos rodando o `file_access_interceptor` via `LD_PRELOAD`, recebe logs indexados de arquivos abertos de volta, agrega e inverte tudo em um roaring bitmap de 3B de pontos enviado ao S3 e grava os metadados de conclusão no MongoDB indexados por Monotonic Revision IDs para seleção em consulta única da `STE base` nos builds seguintes.
- **Como ler:** Leia o fluxo superior da esquerda para a direita para produção do índice (Scheduler -> Workers -> Agregar Roaring Bitmap -> Upload para S3 -> Gravar MRI no MongoDB) e o fluxo inferior para um novo build (inventário hashdeep -> consulta única por MRI no MongoDB para STE base -> união de roaring bitmaps -> + guardrails -> despachar ~0,5%–5% dos testes).
- **Insight central:** Separar o logging ultraleve de syscalls no caminho crítico dos workers da agregação em roaring bitmaps fora do caminho crítico, armazenamento no S3 e busca O(1) por MRI no MongoDB viabiliza seletividade rápida e reprodutível em 50.000 builds semanais.

```text
INDEX PRODUCTION (Completed Build, e.g. M1)
+-------------------+  stream indexed logs   +-------------+   +---------------------------+
|  Build Scheduler  | <====================  |  Aggregate  |-->| Upload opened files +     |
|  (sidecar node)   | =====================> |  & Invert   |   | Roaring Bitmaps (3B) -> S3|
+---+-----+---------+    (Roaring Bitmaps)   +-------------+   +-------------+-------------+
    |     | Send tests                                                       |
    v     v                                                        Record MRI + status
  +-------------------------+   +-------------------------+                  v
  | Worker 1 (LD_PRELOAD)   |   | Worker N (LD_PRELOAD)   |      +-----------------------+
  | open() -> /tmp/pid.log  |   | open() -> /tmp/pid.log  |      | MongoDB (MRI-ordered) |
  +-------------------------+   +-------------------------+      +-----------+-----------+
                                                                             |
NEW BUILD SELECTION (e.g. M2 / Head)                             Single MRI query -> STE base
  [hashdeep: git + codegen] -> diff vs base inventory -> union bitmaps + guardrails -> ~0.5%-5% tests
```

## Estratégias de Seleção de Testes em CI para um Monorepo Dinâmico de 50M de Linhas

| Estratégia | Ruby Dinâmico e Arquivos Não-Código (YAML/Fixtures) | Overhead em Execução | Modos de Falha e Trade-Off Operacional |
| --- | --- | --- | --- |
| Rodar tudo sempre | 100% coberto (sem seleção) | Nenhum extra, mas >10× o custo de CI | 4 meses sequencial; economicamente inviável a 50k builds/semana |
| Análise estática (AST/imports) | Perde metaprogramação, branches por env, YAML/JSON/templates/fixtures | Overhead zero em runtime (pré-execução) | Subseleção perigosa (bugs escapam) ou superseleção lenta perto de 'rodar tudo' |
| Rastreamento linha a linha na VM | Captura linhas Ruby, mas perde ativos não-Ruby e subprocessos | Alto custo de CPU em VMs interpretadas | Lentidão pesada em suítes Ruby massivas; volume ruidoso linha a linha |
| STE da Stripe (`LD_PRELOAD` `open` + Roaring Bitmaps + hashdeep + MRI) | Captura Ruby, metaprogramação, YAML/JSON/fixtures, arquivos gerados e processos filhos | Ultrabaixo (append-only em log temporário no `open`) | Exige lista obrigatória para testes de globbing, banco de baseline (MongoDB + MRI) e ganchos para linters; roda ~5% na média (0,5% mediana) com <10% do custo |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] legacy-code#takes-forever-build-dependencies** (2026-04-09): Atualiza o manual de redução de dependências de build de Feathers para monorepos dinâmicos de 50M linhas em 2026: quando quebrar dependências em compilação não basta, interceptação de `open` via `LD_PRELOAD`, roaring bitmaps de 3B pontos e inventários `hashdeep` cortam a execução no CI para ~5% na média (0,5% mediana) e <10% da computação sem alterar código de aplicação.
- **[CONFIRMS] legacy-code#working-with-feedback** (2026-04-09): Confirma a tese central de Feathers de que feedback rápido e seguro de testes é a base da evolução de software — demonstrando em 50.000 builds/semana (acelerando com adoção de IA) que feedback em minutos exige execução seletiva apoiada em atribuição honesta de escopo global e persistência de falhas anteriores.
- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-04-09): Atualiza a governança de fitness functions arquiteturais para monorepos massivos: pilhas hierárquicas de escopo (escopo raiz `r`) expõem automaticamente acoplamento global ao disparar execuções completas em primitivas pré-carregadas, enquanto testes obrigatórios de globbing e linters seletivos (RuboCop/YAML) mantêm checagens de saúde rápidas sem pontos cegos.
- **[CONFIRMS] pragmatic-programmer#pragmatic-projects** (2026-04-09): Confirma a ênfase do Cap. 9 de PRAG em testes automatizados implacáveis e confiáveis: seleção algorítmica de testes só funciona em produção quando combinada com guardrails pragmáticos (reexecutar falhas anteriores, testes obrigatórios de descoberta) e reprodutibilidade determinística via MongoDB + Monotonic Revision IDs.
