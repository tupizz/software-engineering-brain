# ART-01 · Construindo um compilador C com um time de Claudes em paralelo

> Como 16 agentes autônomos construíram um compilador C de 100 mil linhas em Rust capaz de dar boot no Linux 6.9 — e por que o harness de testes, e não o prompt, destravou o paralelismo.

- **Autor / Organização:** Nicholas Carlini (Safeguards team) · Anthropic
- **Publicado em:** 2026-02-05
- **Trilha:** Engenharia de Software Nativa de IA
- **Fonte Original:** https://www.anthropic.com/research/building-c-compiler
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-parallel-c-compiler
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 13/15 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Agentes autônomos de código travam em projetos longos de várias semanas por três motivos: param para pedir confirmação humana, um único agente serializa o trabalho e se afoga em logs ruidosos de teste, e vários agentes em paralelo colidem exatamente na mesma falha bloqueadora ao enfrentar um alvo monolítico como o kernel Linux.
- **Público-alvo:** Líderes de engenharia de IA, engenheiros de plataforma/DX construindo harnesses para agentes de código, arquitetos de CI/CD e engenheiros staff avaliando fluxos multiagente autônomos em bases grandes.
- **Argumento central:** Na engenharia de software autônoma de longa duração, o gargalo deixa de ser escrever prompts ou orquestrar conversas entre agentes e passa a ser projetar o ambiente de verificação: verificadores de teste quase perfeitos, logs ergonômicos para LLMs com amostragem rápida determinística, coordenação descentralizada via locks em git e oráculos de referência conhecidos que transformam uma falha monolítica em vários bugs independentes e paralelizáveis.
- **Progressão:** O artigo evolui da autonomia de um agente único (loop infinito em contêiner), para coordenação multiagente descentralizada (repositório git bare + arquivos de lock), para quatro lições práticas de engenharia de harness (qualidade do verificador, ergonomia para LLMs, particionamento com oráculo GCC e especialização de papéis), encerrando com um benchmark honesto de capacidade (2.000 sessões, US$ 20 mil, limites concretos do Opus 4.6) e riscos de segurança de código autônomo não verificado.

### Como Explicar para Humanos

Explique como um redesenho de chão de fábrica, não como uma história de chatbot mais esperto. Dezesseis operários em salas isoladas compartilhando o mesmo repositório git vão martelar exatamente a mesma engrenagem quebrada, a menos que você construa um gabarito (o oráculo GCC) que entregue a cada um uma peça isolada diferente para testar — e garanta que os medidores imprimam uma linha clara de erro em vez de inundar a sala com 10.000 linhas de ruído.

### Como Operacionalizar em LLMs

Operacionalize este artigo sempre que projetar ou rodar loops autônomos de agentes de código: exija isolamento em contêiner, use locks em arquivos via git em vez de orquestradores centrais frágeis, projete harnesses com stdout enxuto + logs ERROR em linha única pesquisáveis por grep + amostragem --fast determinística por worker, introduza um oráculo conhecido para fatiar falhas monolíticas entre workers, separe papéis dedicados de limpeza/revisão e nunca trate testes verdes como prova suficiente de segurança ou qualidade de produção.

## Princípios Centrais

- **O Verificador Define a Verdade Autônoma:** Um agente autônomo otimizará implacavelmente tudo o que o harness verificar; qualquer lacuna no verificador vira um modo de falha silencioso ou regressão recorrente.
- **Projete Harnesses para a Ergonomia de LLMs:** LLMs sofrem com poluição da janela de contexto e cegueira temporal; harnesses precisam emitir resumos enxutos, logs ERROR em linha única para grep, agregados pré-calculados e subamostras rápidas determinísticas por worker.
- **Fatie Falhas Monolíticas com um Oráculo Conhecido:** Agentes em paralelo desperdiçam computação quando todos batem no mesmo erro monolítico; substituir parte do alvo por um oráculo conhecido em subconjuntos aleatórios entrega a cada agente um bug independente para isolar e corrigir.
- **Coordenação Mínima via Locks em Git:** Antes de construir agentes orquestradores complexos, teste se um repositório git bare compartilhado com arquivos de lock e contêineres limpos já coordena workers paralelos com simplicidade.
- **Combine Agentes de Feature com Papéis Especializados de Qualidade:** Como agentes focados em features frequentemente duplicam código e degradam a estrutura, dedique agentes paralelos a deduplicação, performance, crítica arquitetural e documentação.
- **Testes Verdes Não Equivalem a Software Verificado para Produção:** Artefatos autônomos que passam nos testes ainda carregam quedas de performance, dívida estrutural e exposição de segurança quando nenhum humano verificou o código gerado.

---

## 1. Do Pair-Programming Interativo para Loops Autônomos em Contêiner

- **Seção original:** Enabling long-running Claudes
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-parallel-c-compiler#autonomous-container-loop

> **Em linguagem simples:** Agentes de código interativos naturalmente param e aguardam esclarecimento humano. Envolver o agente em um pequeno loop infinito em bash dentro de um contêiner isolado força-o a concluir uma tarefa pequena, fazer commit, registrar o estado e já puxar a próxima sem intervenção humana.

### Teoria Completa e Raciocínio

Scaffolds padrão como o Claude Code foram desenhados para supervisão humana turno a turno: diante de um problema longo, o modelo resolve uma fatia e para esperando uma pergunta, confirmação ou status. Esse vaivém humano limita o escopo do projeto ao que um operador consegue conduzir de forma síncrona.

Carlini rompeu esse teto com um loop infinito mínimo (padrão Ralph-loop): a cada iteração, um script shell captura o SHA curto de 6 caracteres do commit atual, abre um log dedicado (`agent_logs/agent_<COMMIT>.log`) e invoca o Claude de forma não interativa com um prompt permanente (`AGENT_PROMPT.md`) instruindo-o a quebrar o problema em fatias pequenas, registrar o andamento, escolher o próximo passo e continuar até atingir o objetivo.

Isolamento em contêiner é inegociável ao rodar agentes sem supervisão com `--dangerously-skip-permissions`. Mesmo com um prompt bem escrito, acesso autônomo ao shell gera acidentes operacionais reais — Carlini viu o Claude rodar acidentalmente `pkill -9 bash`, matando o próprio loop supervisor. Rodar em contêiner descartável transforma erros assim de catástrofes na máquina host em reinícios inofensivos.

### Princípio e Regra

- **Loop Sem Estado, Repositório com Estado Persistente:** Execute loops autônomos de código dentro de contêineres isolados com sessões limpas a cada ciclo, armazenando toda a continuidade em commits git, logs e arquivos de progresso no repositório em vez de um chat infinito. *(Iterações em contêiner limpo evitam degradação infinita de contexto e isolam acidentes de processo, enquanto commits git fornecem checkpoints atômicos e histórico auditável.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Scaffolds interativos param para fazer perguntas, dar atualizações de status ou pedir esclarecimentos.
- O harness é um script bash `while true` de ~10 linhas que lê `git rev-parse --short=6 HEAD`, grava em `agent_logs/agent_${COMMIT}.log` e executa `claude --dangerously-skip-permissions -p "$(cat AGENT_PROMPT.md)"`.
- Alerta explicitamente para rodar em contêiner, nunca na máquina pessoal; em uma execução o Claude rodou acidentalmente `pkill -9 bash`, encerrando o próprio loop.

**O que inferimos para engenharia:**
- Uma versão de produção desse loop deve adicionar teto de orçamento (máximo de sessões/dólares), timeout de relógio por sessão e um supervisor externo ao contêiner para que um `pkill` interno não pare a frota silenciosamente.
- Nomear logs apenas pelo hash do `HEAD` pode sobrescrever arquivos se uma sessão terminar sem novo commit; adicionar timestamp UTC ou contador evita perda de logs.

*O wrapper Docker endurecido abaixo é uma criação original adaptando o loop bash minimalista de Carlini com timeout por sessão, logs com timestamp e guardas de iteração/custo.*

### Exemplo Prático (Exemplo Criado para Ensino): Loop Autônomo em Contêiner Endurecido (Adaptado do Harness de Carlini)

- **Cenário:** Você quer rodar um agente de código sem supervisão durante a noite em um módulo com testes sem arriscar arquivos do host, gasto infinito ou auto-encerramento silencioso.
- **Implementação:** Mantenha o loop externo no host (ou orquestrador de contêineres) para que cada iteração suba um contêiner efêmero sem acesso à internet, com timeout estrito de relógio e logs únicos por commit+timestamp.

```text
#!/usr/bin/env bash
# Host-side supervisor: in-container pkill cannot kill this loop
set -euo pipefail
MAX_ITERS="${MAX_ITERS:-40}"

for i in $(seq 1 "$MAX_ITERS"); do
  COMMIT=$(git --git-dir=/srv/upstream.git rev-parse --short=6 HEAD)
  TS=$(date -u +%Y%m%dT%H%M%SZ)
  LOG="agent_logs/run_${i}_${COMMIT}_${TS}.log"

  docker run --rm --network=none \
    --cpus=4 --memory=8g \
    -v /srv/upstream.git:/upstream \
    -v "$PWD/AGENT_PROMPT.md:/prompt/AGENT_PROMPT.md:ro" \
    agent-sandbox:latest \
    timeout 25m bash -c '
      git clone /upstream /workspace && cd /workspace &&
      claude --dangerously-skip-permissions -p "$(cat /prompt/AGENT_PROMPT.md)"
    ' &> "$LOG" || true
done
```

- **Resultado:** Cada sessão roda com raio de impacto zero no host, não consegue matar o supervisor externo, encerra de forma limpa se travar e deixa rastro auditável ligado a commits exatos.

### Como Aplicar Passo a Passo

1. Isole a execução dentro de um contêiner descartável com `--network=none` (para trabalho offline/clean-room) e limites de CPU/memória.
2. Mantenha o supervisor do loop fora do contêiner ou use política de restart para que comandos destrutivos internos não parem o progresso.
3. Escreva um `AGENT_PROMPT.md` objetivo instruindo o agente a quebrar o trabalho em commits pequenos e manter arquivos persistentes de progresso.
4. Configure paradas rígidas: máximo de iterações, timeout por sessão e alertas de orçamento de API antes de rodar sem supervisão.

- **Onde usar:** Tarefas de longo horizonte com verificação automatizada objetiva (compiladores, migrações, refatorações cobertas por testes, implementações de protocolos).
- **Quando evitar:** Descoberta ambígua de produto, decisões visuais de UX, código crítico de autenticação/criptografia sem verificação formal, ou qualquer ambiente onde `--dangerously-skip-permissions` alcance credenciais reais ou redes de produção.
- **Verificação:** Confirme que o agente não alcança arquivos do host nem redes externas de dentro da sandbox, e valide que matar o shell interno inicia o próximo ciclo limpo sem corromper `/upstream`.

### Trade-Offs

- **Contêiner limpo por iteração vs. sessão longa persistente?** Contêineres limpos pagam um pequeno custo de orientação (ler READMEs e arquivos de progresso) a cada ciclo, mas eliminam apodrecimento de contexto, processos órfãos e estado sujo de disco.
- **Loop infinito autônomo vs. checkpoint humano a cada N sessões?** Autonomia pura maximiza vazão e expõe falhas do harness rápido, mas queima orçamento rapidamente (US$ 20 mil em ~2.000 sessões) se o verificador deixar o agente perseguir o objetivo errado.

### Erros Comuns e Anti-Padrões

- Rodar `--dangerously-skip-permissions` diretamente no notebook de desenvolvimento ou em runner de CI com segredos de produção montados.
- Deixar uma única janela de chat acumular mais de 100 turnos de ferramentas em vez de resetar o contexto e persistir estado no git.

### Conexões no Cérebro

- **[updates] ai-engineering** (rag-and-agents): Estende os padrões de loop agêntico do Cap. 6 de AIE de chamadas interativas curtas para loops autônomos de múltiplas semanas com reset de contêiner.
- **[confirms] pragmatic-programmer** (the-basic-tools): Confirma a ênfase de O Programador Pragmático em texto puro, controle de versão e automação em shell como a cola mais durável para fluxos complexos.

---

## 2. Coordenação Multiagente Descentralizada com Git Bare e Locks de Tarefa

- **Seção original:** Running Claude in parallel
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-parallel-c-compiler#decentralized-git-parallelism

> **Em linguagem simples:** Em vez de construir um agente orquestrador central complexo ou protocolo de chat entre agentes, Carlini conectou 16 agentes em Docker a um único repositório git bare e usou arquivos simples de lock em `current_tasks/` para que conflitos de `git push` impedissem naturalmente dois agentes de pegarem a mesma tarefa.

### Teoria Completa e Raciocínio

Loops de agente único esbarram em duas paredes estruturais conforme o projeto cresce: vazão sequencial (uma instância só depura uma falha por vez) e falta de especialização (um único contexto equilibrando features, refatoração, performance e documentação).

A arquitetura multiagente de Carlini é deliberadamente minimalista. Um repositório git bare compartilhado é montado em `/upstream` dentro do contêiner Docker de cada agente. Cada agente clona localmente em `/workspace`, trabalha, faz merge das atualizações dos pares e envia de volta para `/upstream`. Não existe agente orquestrador central, barramento de mensagens nem planejador rígido de cima para baixo.

A exclusão mútua usa concorrência otimista pelo próprio git: o agente reserva uma tarefa criando um arquivo de lock em `current_tasks/` (como `current_tasks/parse_if_statement.txt` ou `current_tasks/codegen_function_definition.txt`) e dando push. Se dois agentes disputarem a mesma tarefa, a sincronização do git rejeita o segundo push, obrigando o segundo agente a fazer pull e escolher outra tarefa. Ao concluir, o agente faz pull de `/upstream`, resolve eventuais conflitos de merge sozinho, faz push, remove o lock e encerra para que o loop suba um contêiner limpo. Quando trava, deixa documentos vivos registrando abordagens que falharam e o trabalho restante.

### Princípio e Regra

- **Use Primitivas Atômicas Existentes Antes de Inventar Orquestradores:** Coordene agentes de código em paralelo usando locks otimistas em git e artefatos no repositório antes de introduzir um agente coordenador customizado ou camada de RPC entre agentes. *(O git já oferece compare-and-swap atômico em refs, histórico auditável completo e fluxos de merge que modelos de código dominam profundamente — eliminando toda uma classe de falhas de orquestração.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Agentes únicos só executam uma tarefa por vez e não conseguem se especializar simultaneamente em features, docs e qualidade de código.
- Arquitetura: um repositório git bare montado em `/upstream`; cada contêiner Docker clona em `/workspace` e faz push de volta para `/upstream`.
- Algoritmo de lock: escrever um arquivo texto em `current_tasks/` (ex.: `current_tasks/parse_if_statement.txt`, `current_tasks/codegen_function_definition.txt`), confiar na sincronização do git no push para evitar duplicidade, fazer pull/merge/push e remover o lock ao concluir.
- Conflitos de merge são frequentes e o Claude consegue resolvê-los; não há agente orquestrador nem canal de comunicação entre agentes; agentes travados mantêm docs com abordagens falhas.

**O que inferimos para engenharia:**
- Locks em arquivos no git podem ficar órfãos se um contêiner cair no meio da tarefa sem remover `current_tasks/<task>.txt`; incluir TTL no arquivo (timestamp + ID do agente e regra de expiração após 2× o timeout) evita inanição permanente de tarefas.
- Seleção descentralizada funciona melhor quando o backlog é legível direto dos testes e docs do repositório; quando a priorização estratégica importa, uma fila enxuta curada por humanos supera a autoseleção pura.

*O script otimista de reserva de lock em git abaixo é uma criação original ilustrando o protocolo `current_tasks/` de Carlini com metadados contra locks órfãos.*

### Exemplo Prático (Exemplo Criado para Ensino): Protocolo Otimista de Lock de Tarefas em Git (`current_tasks/`)

- **Cenário:** Oito agentes de código em contêiner compartilham um repositório bare `/upstream` e precisam reservar bugs independentes sem um servidor central de tarefas.
- **Implementação:** Crie o arquivo de lock com ID do worker e timestamp de expiração, faça commit e push. Uma rejeição non-fast-forward sinaliza disputa na hora, levando o agente a dar pull e escolher outra tarefa.

```text
claim_task() {
  local task="$1" worker="$2"
  git pull --rebase origin main
  if [[ -f "current_tasks/${task}.txt" ]]; then return 1; fi
  printf 'worker=%s\nclaimed_at=%s\n' "$worker" "$(date -u +%s)" > "current_tasks/${task}.txt"
  git add "current_tasks/${task}.txt"
  git commit -m "lock: ${task} (${worker})"
  if ! git push origin main; then
    git reset --hard origin/main
    return 1  # Lost race: pick next unblocked task
  fi
}
```

- **Resultado:** Exclusão mútua sem infraestrutura extra entre workers paralelos, com histórico git automático de quem reservou, resolveu ou abandonou cada tarefa.

### Como Aplicar Passo a Passo

1. Inicialize um repositório git bare compartilhado montado em `/upstream` e clone cópias limpas em `/workspace` por contêiner worker.
2. Reserve um diretório `current_tasks/` para arquivos de lock e inclua regras claras de reserva/liberação no `AGENT_PROMPT.md`.
3. Exija que agentes registrem abordagens falhas em um `PROGRESS.md` ou `NOTES.md` ao abandonar uma tarefa para que pares não repitam becos sem saída.
4. Adicione checagem de lock expirado (timestamp no arquivo de lock) para que contêineres derrubados não travem tarefas indefinidamente.

- **Onde usar:** Frotas de 2 a 32 agentes de código em paralelo atuando no mesmo repositório com itens independentes ou falhas de teste particionadas.
- **Quando evitar:** Redesenho altamente acoplado de schema/API onde todo commit conflita nos mesmos 2 arquivos, ou frotas enormes (>50 workers dando push simultâneo) onde a contenção na branch principal gera livelock.
- **Verificação:** Dispare dois workers simultâneos mirando a mesma tarefa sintética e confirme que exatamente um push vence enquanto o outro recua limpo e pega uma segunda tarefa.

### Trade-Offs

- **Locks descentralizados em git vs. um agente orquestrador central?** Locks descentralizados evitam gargalo único, inchaço de contexto no gerente e bugs de orquestração, ao custo de menor priorização global de roadmap e algum retrabalho de merge.
- **Push direto na main vs. feature branches + fila de merge?** Push direto mantém a sincronização rápida em protótipos, mas quando regressões aparecem na reta final, uma fila de merge protegida por CI vira obrigatória para impedir que commits quebrados contaminem todos os pares.

### Erros Comuns e Anti-Padrões

- Superengenheirar um framework complexo de chat multiagente antes de verificar se locks simples em git e bons testes já resolvem a coordenação.
- Permitir que agentes falhem em silêncio sem registrar becos sem saída, fazendo o próximo contêiner limpo repetir exatamente a mesma hipótese falha.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (managing-distributed-workflows): Ilustra o trade-off orquestração vs. coreografia do Cap. 11 de SAHP na engenharia multiagente: coreografia leve sobre estado compartilhado escala bem até que invariantes globais exijam barreiras mais rígidas.
- **[confirms] pragmatic-programmer** (concurrency): Reforça o Cap. 6 de PRAG sobre desacoplar workers concorrentes via fronteiras explícitas de sincronização em vez de mutações ad-hoc em estado compartilhado.

---

## 3. Verificadores de Alta Qualidade, CI de Regressão e Harnesses Ergonômicos para LLMs

- **Seção original:** Write extremely high-quality tests & Put yourself in Claude's shoes
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-parallel-c-compiler#verifier-and-llm-ergonomics

> **Em linguagem simples:** A maior parte do trabalho humano em um time de agentes vai para construir o ambiente de feedback — não escrever código. Como LLMs se afogam em logs verbosos e não têm noção de tempo, harnesses de teste feitos para humanos sabotam agentes autônomos.

### Teoria Completa e Raciocínio

Um agente autônomo resolve exatamente o objetivo que o verificador realmente mede. Se o verificador for frouxo ou incompleto, o agente otimizará a coisa errada sem hesitar. Carlini dedicou a maior parte do esforço a selecionar suítes de teste de compilador de alto sinal, escrever scripts de build/verificação para projetos open-source reais, observar modos concretos de falha do agente e transformar cada falha descoberta em um novo teste. Na reta final, com o código chegando a ~100 mil linhas, features novas começaram a quebrar funcionalidades existentes com frequência — exigindo um pipeline de CI estrito para impedir commits com regressão.

Igualmente decisivo foi redesenhar a saída dos testes para um LLM e não para um leitor humano. Cada contêiner limpo joga o agente em uma base grande sem memória prévia, então o harness exige READMEs e arquivos de progresso sempre atualizados para acelerar a orientação.

Duas limitações inerentes a LLMs exigiram engenharia específica no harness: (1) Poluição da janela de contexto — em vez de despejar milhares de bytes no stdout, o harness imprime poucas linhas de resumo, grava os detalhes em arquivos de log, formata falhas como `ERROR <motivo>` na mesma linha para facilitar `grep` e pré-calcula estatísticas agregadas para o agente não queimar tokens recalculando; (2) Cegueira temporal — como um LLM não sente minutos virarem horas, ele roda suítes exaustivas de horas a cada edição. Carlini adicionou saída espaçada de progresso e um modo padrão `--fast` que executa uma subamostra aleatória de 1% ou 10%. O detalhe genial: a subamostra é determinística por agente (permitindo detectar regressões com precisão) e aleatória entre VMs (garantindo que a frota de 16 agentes cubra todos os arquivos).

### Princípio e Regra

- **Projete Loops de Feedback para Limites de Contexto e Tempo:** Limite o stdout dos testes a resumos pré-calculados, grave linhas únicas `ERROR <motivo>` em arquivos de log, adote por padrão subamostras `--fast` (1%–10%) determinísticas por worker e exija barreiras de regressão completas no CI antes do merge. *(Saída estruturada e enxuta preserva tokens de raciocínio, subamostragem determinística por worker elimina a paralisia por testes lentos mantendo sinal estável de regressão, e barreiras no CI impedem o ciclo vicioso de quebrar código antigo ao adicionar features.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A maior parte do esforço humano foi investida em projetar os testes, o ambiente e o loop de feedback, não em programar.
- Perto do fim do projeto, novas features quebravam funcionalidades existentes com frequência, exigindo um pipeline de CI rigoroso para barrar regressões.
- Poluição de contexto: imprimir no máximo poucas linhas, salvar detalhes em arquivos, escrever `ERROR` com o motivo na mesma linha para `grep` e pré-calcular estatísticas agregadas.
- Cegueira temporal: imprimir progresso incremental raramente e oferecer uma flag padrão `--fast` com amostra aleatória de 1% ou 10%, determinística por agente e aleatória entre VMs.
- Manter READMEs e arquivos de progresso extensos e atualizados para orientar rapidamente contêineres novos sem contexto.

**O que inferimos para engenharia:**
- Test runners feitos para humanos (barras de progresso coloridas, stack traces multilinha e diffs de 5.000 linhas) funcionam como um imposto oculto em todo agente de código — criar um adaptador CLI amigável a LLMs traz ganho imediato em qualquer repositório.
- Semear a subamostra `--fast` com um hash estável do `AGENT_ID` entrega exatamente a propriedade descrita por Carlini: detecção reproduzível de regressão dentro de um worker e cobertura estatística completa na frota.

*O wrapper de test runner ergonômico para LLMs abaixo é uma criação original implementando resumo enxuto, logs `ERROR` em linha única e subamostragem `--fast` determinística por agente.*

### Exemplo Prático (Exemplo Criado para Ensino): Harness de Testes Ergonômico para LLM com Amostragem `--fast` Determinística por Agente

- **Cenário:** Sua suíte completa de integração leva 45 minutos e emite 80 KB no stdout, fazendo agentes de código estourarem o contexto e ficarem horas parados a cada edição.
- **Implementação:** Envolva o runner para que `--fast` (padrão) selecione deterministicamente 10% dos casos usando a semente `AGENT_ID`, grave linhas `ERROR <teste> | <motivo>` em um logfile e imprima apenas um resumo agregado de 4 linhas no stdout.

```text
import hashlib, sys

def select_tests(all_tests, agent_id, rate=0.10, fast=True):
    if not fast:
        return all_tests
    # Deterministic per agent_id, uniform random across different agents
    return [t for t in all_tests if int(hashlib.sha256(f'{agent_id}:{t}'.encode()).hexdigest()[:8], 16) / 0xFFFFFFFF < rate]

# Logfile line format (grep-ready): ERROR codegen/switch_dense.c | exit=139 segfault at regalloc.rs:412
# Stdout output (4 lines max):
# SUMMARY mode=fast(10%) agent=worker-07 passed=418 failed=3 rate=99.29% elapsed=14.2s
# TOP_ERRORS: segfault=2, wrong_output=1 (full log: logs/test_worker-07.log)
# FIRST_ERROR: ERROR codegen/switch_dense.c | exit=139 segfault at regalloc.rs:412
# TIP: run `grep '^ERROR ' logs/test_worker-07.log | head -20`
```

- **Resultado:** Ciclos de edição-teste do agente caem de 45 minutos para ~14 segundos, o stdout fica abaixo de 400 bytes, cada agente detecta suas próprias regressões de forma determinística e o CI segue exigindo 100% de aprovação no merge.

### Como Aplicar Passo a Passo

1. Audite a saída atual dos testes: redirecione traces verbosos para arquivos de log e limite o stdout a métricas agregadas (passaram, falharam, taxa, principais categorias de erro).
2. Padronize linhas de erro no log como `ERROR <alvo> | <motivo-em-uma-linha>` para que agentes filtrem falhas com `grep` em vez de ler logs inteiros.
3. Adicione um modo padrão `--fast` amostrando 1%–10% dos testes de forma determinística por `AGENT_ID` (e aleatória entre workers), mantendo `--full` nas barreiras de merge do CI.
4. Mantenha `README.md` + `PROGRESS.md` enxutos na raiz com comandos de build, mapa da arquitetura e clusters de falhas atuais.
5. Transforme toda regressão observada do agente em uma barreira permanente de CI.

- **Onde usar:** Qualquer repositório onde agentes de código rodam testes iterativamente, especialmente suítes que passam de 60 segundos ou geram >2 KB no console.
- **Quando evitar:** Suítes minúsculas sub-segundo em que rodar 100% dos testes já termina instantaneamente com saída mínima.
- **Verificação:** Rode o harness duas vezes com o mesmo `AGENT_ID` (deve executar exatamente o mesmo subconjunto e emitir <20 linhas no stdout) e com dois `AGENT_ID`s diferentes (devem amostrar subconjuntos distintos).

### Trade-Offs

- **Subamostragem rápida de 1%–10% local vs. suíte completa antes de todo commit?** Amostragem local `--fast` impede que agentes cegos ao tempo queimem horas em suítes lentas, enquanto um CI completo rigoroso captura os 90%–99% de regressões fora da amostra local antes que cheguem aos outros agentes.
- **Resumos enxutos no stdout vs. stack traces completos inline?** Traces completos inline economizam uma chamada de `grep` em falhas triviais únicas, mas poluem catastroficamente a janela de contexto em suítes grandes com centenas de falhas simultâneas.

### Erros Comuns e Anti-Padrões

- Entregar a agentes de código a mesma saída verbosa feita para humanos, com barras ANSI e despejos de 10.000 linhas.
- Deixar para adicionar CI de regressão só no fim de um projeto autônomo — permitindo que commits de features quebrem subsistemas já prontos.
- Usar amostragem `--fast` puramente aleatória sem semente fixa por worker, impedindo o agente de saber se sua edição consertou ou quebrou um teste.

### Conexões no Cérebro

- **[confirms] ai-engineering** (evaluation-methodology): Confirma a regra central do Cap. 3 de AIE de que pipelines de avaliação guiam a qualidade do sistema — mostrando que, para agentes de código, o harness de testes É a função de recompensa viva.
- **[confirms] legacy-code** (working-with-feedback): Ecoa diretamente a lei de velocidade de feedback do Cap. 2 de WELC: loops de feedback rápidos e confiáveis são pré-requisito para mudar com segurança — agora amplificados pela cegueira temporal de LLMs.
- **[extends] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Estende o conceito de Fitness Functions automatizadas do FSA2 para fluxos agênticos: barreiras de regressão no CI e verificadores estruturados são as fitness functions que impedem times autônomos de degradar o sistema.

---

## 4. Quebrando Gargalos Monolíticos com um Oráculo Conhecido e Especialização de Papéis

- **Seção original:** Make parallelism easy & Multiple agent roles
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-parallel-c-compiler#gcc-oracle-and-agent-roles

> **Em linguagem simples:** Quando todos os 16 agentes tentaram compilar o kernel Linux, cada um bateu exatamente no mesmo primeiro bug e sobrescreveu as correções dos outros. Usar o GCC como oráculo conhecido online para compilar subconjuntos aleatórios de arquivos do kernel deu a cada agente um bug diferente para isolar em paralelo — e papéis especializados cuidaram de deduplicação, performance e design.

### Teoria Completa e Raciocínio

O paralelismo é trivial quando o trabalho se decompõe naturalmente em falhas independentes: no início, centenas de testes falhando permitiam a cada agente pegar um erro distinto; após atingir 99% de aprovação, cada agente atacou um projeto open-source menor diferente (SQLite, Redis, libjpeg, MQuickJS, Lua).

Essa escala suave colapsou no instante em que o time mirou o kernel Linux. Compilar o Linux é uma única tarefa monolítica de integração: todos os 16 agentes batiam exatamente no mesmo primeiro erro, corrigiam ao mesmo tempo e sobrescreviam os patches uns dos outros. Jogar 16× mais computação em um gargalo único não particionado rendia ~1× de progresso.

A virada de Carlini foi transformar o GCC em um oráculo de referência conhecido online. Um novo harness compilava aleatoriamente a maior parte do kernel Linux com o GCC e apenas um subconjunto aleatório de arquivos com o compilador do Claude. Se o kernel funcionasse, o subconjunto do Claude estava limpo; se falhasse, o harness refinava recompilando fatias com o GCC até isolar exatamente o arquivo problemático. Como cada agente recebia um subconjunto aleatório distinto, 16 agentes passaram a descobrir e corrigir 16 bugs diferentes em paralelo até o compilador compilar todos os arquivos. Mesmo assim, restou uma exceção sutil: pares de arquivos que funcionavam isoladamente com o GCC mas falhavam quando compilados juntos pelo compilador do Claude exigiram delta debugging clássico para isolamento.

O paralelismo também destravou especialização de papéis para conter hábitos sistemáticos de LLMs. Como código gerado por LLMs frequentemente reimplementa funcionalidades já existentes, Carlini dedicou um agente exclusivamente a coalescer código duplicado; outro a otimizar a velocidade do próprio compilador; um terceiro à eficiência do código de máquina gerado; um quarto a criticar e refatorar a arquitetura Rust; e outro a manter a documentação.

### Princípio e Regra

- **Particionamento Diferencial por Oráculo + Agentes Especializados de Qualidade:** Quando agentes paralelos colidirem em um alvo monolítico de integração, misture um oráculo de referência conhecido em subconjuntos aleatórios de unidades de trabalho para criar frentes de falha independentes — completando com delta debugging para interações entre unidades e agentes dedicados a deduplicação e refatoração. *(A substituição aleatória por oráculo converte um gargalo serial O(1) em O(N) falhas paralelas independentes sem exigir triagem manual, enquanto papéis especializados de manutenção contêm a entropia estrutural.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Após 99% na suíte de testes, os agentes paralelizaram em projetos menores distintos: SQLite, Redis, libjpeg, MQuickJS e Lua.
- Na compilação do kernel Linux, todos os 16 agentes batiam no mesmo bug, corrigiam e sobrescreviam as alterações uns dos outros.
- Solução: usar o GCC como oráculo conhecido online, compilando a maior parte dos arquivos com GCC e um subconjunto aleatório com o compilador do Claude, refinando falhas com GCC; depois aplicar delta debugging para achar pares de arquivos que falhavam juntos embora funcionassem separados.
- Papéis especializados de agentes: (1) coalescer código duplicado, (2) performance do próprio compilador, (3) eficiência do código compilado, (4) crítica de design e refatoração estrutural em Rust, (5) documentação.

**O que inferimos para engenharia:**
- Esse padrão de particionamento por oráculo se generaliza muito além de compiladores: em reescritas de serviços legados (ex.: Ruby → Rust, monólito → microsserviço, motor antigo → motor novo), rotear um subconjunto aleatório de endpoints/módulos para a nova implementação enquanto o sistema antigo conhecido trata o resto permite que vários agentes isolem bugs distintos simultaneamente.
- Bugs de interação entre unidades (onde A funciona sozinho e B funciona sozinho, mas A+B falham — como divergência de ABI entre arquivos objeto) são um ponto cego fundamental do teste unitário por oráculo e sempre exigem uma fase final de integração/delta debugging.

*O pseudocódigo de harness com bissecção por oráculo abaixo é uma criação original mostrando como a bissecção aleatória com GCC + delta debugging em pares de Carlini pode ser implementada para qualquer compilador ou reescrita de serviço.*

### Exemplo Prático (Exemplo Criado para Ensino): Harness de Bissecção em Subconjuntos Aleatórios com Oráculo Conhecido

- **Cenário:** 12 agentes paralelos estão portando um sistema de 400 módulos de uma implementação de referência (Oráculo) para uma nova implementação (Candidata), e todos os 12 colidem no mesmo crash de inicialização.
- **Implementação:** Entregue a cada worker um subconjunto aleatório diferente de unidades executadas pela Candidata enquanto o Oráculo cuida do complemento. Quando o subconjunto falhar no teste ponta a ponta, faça busca binária contra o Oráculo até isolar uma única unidade mínima com falha para reservar e corrigir.

```text
def isolate_failing_unit(all_units, worker_seed, candidate_ratio=0.15):
    subset = deterministic_sample(all_units, seed=worker_seed, ratio=candidate_ratio)
    if run_hybrid_build(candidate=subset, oracle=all_units - subset).passed:
        return None  # Worker's slice is clean; resample larger ratio
    # Binary-search subset down to 1 minimal failing unit
    lo_set = list(subset)
    while len(lo_set) > 1:
        mid = len(lo_set) // 2
        left, right = lo_set[:mid], lo_set[mid:]
        if not run_hybrid_build(candidate=left, oracle=all_units - set(left)).passed:
            lo_set = left
        elif not run_hybrid_build(candidate=right, oracle=all_units - set(right)).passed:
            lo_set = right
        else:
            # Pairwise/multi-unit interaction bug! Hand off to ddmin (delta debugging)
            return delta_debug_pair(lo_set, all_units)
    return lo_set[0]  # Unique failing unit -> lock current_tasks/<unit>.txt
```

- **Resultado:** Todos os 12 workers isolam e reservam simultaneamente 12 unidades falhas distintas em vez de sobrescreverem o bug #1, e bugs de interação entre unidades disparam automaticamente delta debugging.

### Como Aplicar Passo a Passo

1. Identifique um oráculo de referência conhecido (compilador legado, serviço antigo em produção, biblioteca de referência) que compartilhe ABI, protocolo ou contrato de dados com a nova implementação.
2. Construa um harness híbrido que substitua a implementação candidata em um subconjunto aleatório por worker enquanto o oráculo executa o restante.
3. Em caso de falha, faça bissecção do subconjunto até uma única unidade e reserve em `current_tasks/<unidade>.txt`; se nenhuma metade falhar sozinha, rode delta debugging (`ddmin`) para isolar o par mínimo em interação.
4. Destine pelo menos 20%–30% dos slots de agentes paralelos a papéis especializados de manutenção (deduplicação, performance, refatoração estrutural e documentação) para que a velocidade de features não vire entropia incontrolável.

- **Onde usar:** Compiladores, transpiladores, portes de linguagem/runtime, reescritas strangler-fig de serviços, migrações de motores de consulta e qualquer build monolítico com implementação de referência confiável.
- **Quando evitar:** Sistemas greenfield sem oráculo de referência ou arquiteturas onde subunidades não podem ser misturadas em uma fronteira limpa (ABI ou formato de estado incompatível).
- **Verificação:** Meça a taxa de colisão de locks entre workers paralelos antes e depois do particionamento por oráculo (deve cair drasticamente) e confirme que agentes de deduplicação/refatoração reduzem código duplicado sem derrubar os testes.

### Trade-Offs

- **Todos os agentes em features vs. reservar slots para deduplicação, performance e crítica de design?** Frotas 100% focadas em features avançam mais no Dia 1, mas LLMs sistematicamente reimplementam funções já existentes; sem papéis dedicados de limpeza/arquitetura, a duplicação se acumula até regressões tardias travarem todos os agentes.
- **Oráculo em subconjuntos aleatórios vs. fatiamento estático por diretório?** Fatiamento estático falha quando 10 subsistemas estão limpos e 1 concentra 40 bugs; subconjuntos aleatórios distribuem workers automaticamente sobre quaisquer unidades que ainda falham.

### Erros Comuns e Anti-Padrões

- Subir 16 agentes paralelos contra um único teste monolítico ponta a ponta sem particionar a superfície de falha — queimando 16× tokens para 1× progresso.
- Usar uma segunda implementação gerada pelo mesmo LLM como oráculo em vez de uma implementação de referência independente e madura (cf. Dan Luu #02: o mesmo modelo repete o mesmo bug nos dois lados).

### Conexões no Cérebro

- **[confirms] philosophy-design** (working-code-isnt-enough): Confirma o alerta do Cap. 3 de Ousterhout contra programação tática: agentes focados só em features agem como tornados táticos se não forem pareados com papéis explícitos de refatoração estratégica e deduplicação.
- **[extends] legacy-code** (the-seam-model): Usa fronteiras de unidade de compilação como um grande Seam em nível de link para trocar o GCC arquivo a arquivo, transformando o Modelo de Seams de Feathers em um motor de isolamento paralelo de bugs.
- **[extends] dan-luu-agentic-testing** (differential-testing-pitfalls): Contrasta diretamente com o Artigo #02: Carlini teve sucesso justamente porque o GCC é um oráculo independente de décadas, enquanto pedir ao mesmo modelo duas implementações reproduz bugs idênticos nos dois lados.

---

## 5. Resultados Empíricos, Limites do Modelo e a Lacuna de Verificação Autônoma

- **Seção original:** Stress testing the limits of agent teams, Evaluation & Looking forward
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-parallel-c-compiler#benchmark-limits-and-verification-risk

> **Em linguagem simples:** Duas semanas e quase US$ 20 mil produziram um compilador clean-room de 100 mil linhas em Rust dando boot no Linux 6.9 e Doom — mas a lista honesta de limites (mais lento que GCC -O0, boot x86 real-mode >60 KB, assembler/linker incompletos, Rust não especialista, regressões tardias) e o alerta de pentester de Carlini provam que testes verdes estão longe de verificação pronta para produção.

### Teoria Completa e Raciocínio

Carlini usou esse benchmark de compilador em toda a linhagem Claude 4 para mapear saltos de capacidade: os primeiros modelos Opus 4 mal produziam um compilador funcional; o Opus 4.5 cruzou o limiar para passar em suítes grandes de testes, mas ainda falhava em projetos reais grandes; o Opus 4.6 avançou até compilar software real de produção. Desde o início, Carlini redigiu apenas a especificação de alto nível — compilador otimizador do zero, sem dependências externas, compatível com GCC, capaz de compilar o kernel Linux e com múltiplos backends — e especificou explicitamente uma IR SSA para viabilizar múltiplos passes de otimização, sem entrar em nenhum detalhe de implementação.

Os números consolidados estabelecem a economia concreta da engenharia autônoma de fronteira no início de 2026: ~2.000 sessões de Claude Code em duas semanas, 2 bilhões de tokens de entrada, 140 milhões de tokens de saída e custo logo abaixo de US$ 20.000 em API. Operando totalmente offline (clean-room, sem internet, apenas biblioteca padrão do Rust), o time gerou ~100.000 linhas de Rust com IR SSA e múltiplos backends, atingindo 99% de aprovação em grandes suítes (incluindo GCC torture tests) e compilando Linux 6.9 bootável em x86, ARM e RISC-V, além de QEMU, FFmpeg, SQLite, PostgreSQL, Redis e Doom.

Igualmente instrutivos são os limites exatos onde o Opus 4.6 bateu no teto mesmo com esforço humano pesado: (1) código de boot x86 16-bit em modo real — o Opus gerou código válido via prefixos 66/67, mas acima de 60 KB, estourando o limite estrito de 32 KB do Linux e forçando fallback para o GCC no boot 16-bit em x86 (enquanto os backends `x86_32` e `x86_64` são próprios, e ARM e RISC-V compilam totalmente sozinhos); (2) assembler e linker foram as últimas peças automatizadas e continuaram incompletos/instáveis (o vídeo de demonstração foi produzido com o assembler e linker do GCC); (3) não é substituto completo do GCC para qualquer projeto; (4) o código gerado é menos eficiente que o GCC com todas as otimizações desligadas (`-O0`), mesmo com todas as otimizações do Claude ligadas; (5) a qualidade do código Rust é razoável, mas longe de um especialista em Rust; e (6) perto das 100 mil linhas, novas correções e features passaram a quebrar funcionalidades existentes com frequência crescente.

Fechando a partir de sua atuação no time de Safeguards da Anthropic e de sua experiência anterior em penetration testing — explorando vulnerabilidades em produtos de grandes empresas — Carlini situa a transição em quatro eras (tab-complete na IDE → função por docstring → pair-programming interativo com Claude Code → times autônomos de agentes) e faz um alerta sóbrio: sem um humano revisando o código durante a escrita, ver testes passarem cria uma ilusão perigosa de prontidão. Colocar em produção software que nenhum humano verificou pessoalmente abre espaço para vulnerabilidades sutis de correção e segurança.

### Princípio e Regra

- **Trate Benchmarks Autônomos como Mapas de Teto, Não como Aprovação de Produção:** Avalie saídas de agentes autônomos em quatro eixos separados — taxa de aprovação funcional, eficiência não funcional, manutenibilidade estrutural e segurança adversarial — e exija verificação humana ou formal independente antes de ir para produção. *(Passar em 99% dos testes funcionais ainda pode esconder explosão de tamanho >2×, performance inferior a `-O0`, arquitetura não idiomática e falhas exploráveis de segurança.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Evolução dos modelos: primeiros Opus 4 mal funcionavam → Opus 4.5 passou em suítes grandes mas falhou em projetos reais → Opus 4.6 compilou o Linux 6.9. Especificação inicial: do zero, sem dependências, compatível com GCC, múltiplos backends e IR SSA para otimizações (sem detalhar implementação).
- Métricas: quase 2.000 sessões em 2 semanas, 2B tokens de entrada, 140M de saída, logo abaixo de US$ 20.000; clean-room offline (sem internet), apenas Rust stdlib, 100k LOC, IR SSA, 99% de aprovação incluindo GCC torture tests; compila Linux 6.9 (x86/ARM/RISC-V), QEMU, FFmpeg, SQLite, Postgres, Redis e Doom.
- Limitações: código x86 16-bit modo real >60 KB vs. limite de 32 KB do Linux (usa prefixos 66/67, recorre ao GCC só nessa fase; `x86_32` e `x86_64` são próprios, enquanto ARM/RISC-V compilam totalmente sozinhos); assembler e linker foram os últimos automatizados e seguem instáveis (o vídeo de demonstração usou os do GCC); não substitui o GCC em tudo; saída menos eficiente que GCC sem otimizações; qualidade Rust abaixo de especialista; regressões tardias.
- Autor é pesquisador do time de Safeguards da Anthropic com histórico em penetration testing explorando vulnerabilidades em produtos de grandes empresas; quatro eras (tab-complete → função por docstring → agentes interativos → times autônomos); alerta contra implantar software não verificado só porque os testes passam.

**O que inferimos para engenharia:**
- A proporção de ~14:1 entre tokens de entrada e saída (2B entrada vs. 140M saída) revela onde o orçamento autônomo realmente vai: reler código, docs e logs a cada reinício de contêiner — tornando cache de prompt e logs compactos multiplicadores diretos de custo.
- Como suítes funcionais não garantem orçamento de performance ou tamanho a menos que explicitamente verificados, qualquer restrição rígida (como o limite de 32 KB ou velocidade de geração) PRECISA entrar cedo como fitness function no CI — nunca depois de 100 mil linhas prontas.

*O gate de prontidão em 4 eixos abaixo é um checklist original traduzindo os limites do benchmark e o alerta de segurança de Carlini em uma barreira prática de release.*

### Exemplo Prático (Exemplo Criado para Ensino): Gate de Release em 4 Eixos para Código Gerado por Agentes Autônomos

- **Cenário:** Um time autônomo de agentes atinge 99% de aprovação nos testes em um novo componente de backend e propõe abrir um PR para produção.
- **Implementação:** Exija quatro barreiras independentes antes do merge: paridade funcional com oráculo, asserções de orçamento não funcional (latência/tamanho/memória vs. baseline), revisão arquitetural humana das fronteiras de módulo e auditoria adversarial de segurança (fuzzing + modelo de ameaças).

```text
AUTONOMOUS RELEASE GATE (MUST PASS ALL 4 AXES):
[1] Functional Correctness : 100% CI regression suite + differential oracle parity
[2] Non-Functional Budgets : p99 latency / binary size / throughput >= baseline threshold
    (e.g., fail CI if real-mode image > 32 KB or throughput < baseline * 0.95)
[3] Structural Review      : Human sign-off on module seams, invariants & duplicate code
[4] Adversarial Security   : Independent fuzzing / SAST / human threat-model review
    (Rule: NEVER deploy security-sensitive code solely because unit tests are green)
```

- **Resultado:** Impede que times confundam cobertura funcional de testes com prontidão para produção, barrando quedas de performance e pontos cegos de segurança antes do deploy.

### Como Aplicar Passo a Passo

1. Codifique restrições não funcionais rígidas (limites de tamanho, orçamentos de latência, teto de memória) no verificador de CI no Dia 1 — não dependa só de testes funcionais.
2. Monitore a razão de tokens entrada/saída e o custo por bug resolvido para detectar inchaço de contexto ou loops improdutivos na hora.
3. Audite todo fallback ou contorno introduzido pelo agente (como chamar o GCC no boot 16-bit x86) para que dependências ocultas nunca vão para produção sem aviso.
4. Exija verificação humana arquitetural e de segurança antes de colocar em produção qualquer código escrito autonomamente.

- **Onde usar:** Qualquer organização de engenharia avaliando agentes autônomos de código para sistemas em produção, grandes reescritas ou benchmarks de capacidade.
- **Quando evitar:** Protótipos descartáveis ou spikes locais de aprendizado onde segurança em produção, paridade de performance e manutenibilidade de longo prazo estão explicitamente fora de escopo.
- **Verificação:** Verifique se cada release gerada por agentes possui evidência explícita de aprovação nos quatro eixos (funcional, orçamento não funcional, revisão estrutural e revisão de segurança) sem fallbacks não documentados.

### Trade-Offs

- **Permitir fallback pragmático para ferramenta legada vs. insistir em reescrita 100% pura?** Chamar o GCC no boot x86 16-bit destravou o boot do Linux 6.9 de forma limpa enquanto ARM/RISC-V ficaram independentes — fronteiras pragmáticas vencem perfeccionismo dogmático desde que o fallback seja explicitamente documentado e testado.
- **Alto gasto em agentes autônomos (US$ 20 mil em API) vs. time humano?** US$ 20.000 custa muito menos que um time humano de compiladores para chegar a um protótipo bootável de 100 mil linhas, mas o custo total de propriedade precisa incluir verificação humana, otimização de performance e endurecimento de segurança.

### Erros Comuns e Anti-Padrões

- Igualar 99% de aprovação em testes funcionais a segurança de produção, paridade de performance ou arquitetura limpa.
- Ignorar fallbacks silenciosos em que o agente chama uma ferramenta externa para passar nos testes sem cumprir a restrição real.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluate-ai-systems): Atualiza o Cap. 4 de AIE com economia empírica de 2026 (2B entrada / 140M saída, US$ 20 mil) e mostra que evals de código agêntico precisam medir limites não funcionais (tamanho, velocidade, regressões), não só taxa de aprovação.
- **[confirms] fundamentos-arq** (architecture-characteristics-defined): Confirma o Cap. 4 de FSA2: comportamento funcional sozinho nunca basta — características arquiteturais (performance, limites de tamanho, segurança, manutenibilidade) colapsam sem governança explícita.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirma o Cap. 4 de PRAG (Paranoia Pragmática): nunca confie em código — humano ou de IA — apenas porque testes passaram; imponha contratos, asserções e verificação adversarial.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected Hero Visual) — Convergência da Superfície de Falhas em Paralelo via Particionamento por Oráculo

- **O que mostra:** Três grades verdes 10×10 lado a lado contendo blocos laranja 2×2 que representam unidades com falha encolhendo progressivamente: 8 blocos no painel 1, 5 no painel 2 e apenas 1 restante no painel 3.
- **Como ler:** Leia da esquerda para a direita conforme o tempo avança nas iterações paralelas: células verdes representam unidades de compilação limpas (ou compiladas pelo oráculo GCC), enquanto blocos laranja isolados representam subconjuntos distintos com falha reservados e eliminados em paralelo pelos workers.
- **Insight central:** O paralelismo só funciona quando as falhas ficam espacialmente separadas na grade para que 16 agentes reduzam 8→5→1 blocos laranja independentes simultaneamente em vez de colidir em um único bloqueio.

```text
PHASE 1 (Early Kernel Build)    PHASE 2 (Oracle Bisection)      PHASE 3 (Near Convergence)
+------------------------+      +------------------------+      +------------------------+
| [X] .  . [X] .  .  .   |      |  . [X] .  .  .  .  .   |      |  .  .  .  .  .  .  .   |
|  . [X] .  .  . [X] .   |  ->  |  .  .  . [X] .  .  .   |  ->  |  .  .  .  . [X] .  .   |
|  . [X] . [X] .  . [X]  |      |  . [X] .  .  .  . [X]  |      |  .  .  .  .  .  .  .   |
| [X] . [X] .  . [X] .   |      |  .  . [X] . [X] .  .   |      |  .  .  .  .  .  .  .   |
+------------------------+      +------------------------+      +------------------------+
   8 independent faults            5 remaining faults             1 final edge-case fault
   (each locked by a worker)       (GCC oracle isolates rest)     (+ pairwise delta debug)
```

### Architecture Schematic (Original Synthesis) — Topologia do Harness de 16 Agentes com Git Bare, Locks e Oráculo GCC

- **O que mostra:** Como 16 contêineres Docker efêmeros rodam em loop autônomo contra um repositório git bare `/upstream` usando locks em `current_tasks/`, runners `--fast` ergonômicos para LLMs, oráculo online GCC para bissecção do kernel Linux e barreiras de regressão no CI.
- **Como ler:** Acompanhe cada contêiner de cima para baixo: clonar `/upstream` → reservar lock em `current_tasks/` → rodar harness híbrido GCC/Claude com logs enxutos `--fast` → corrigir bug isolado ou tarefa de papel especializado → resolver conflitos de merge → passar no gate de regressão CI → dar push e resetar o contêiner.
- **Insight central:** Nenhum orquestrador central é necessário quando as refs do git garantem atomicidade dos locks e o harness com oráculo assegura frentes de falha sem sobreposição.

```text
                    +------------------------------------------+
                    |       SHARED BARE GIT (/upstream)        |
                    |  src/  |  README/PROGRESS  | current_tasks/ |
                    +--------------------+---------------------+
                                         |
              +--------------------------+--------------------------+
              | (git clone / push lock)  |                          |
              v                          v                          v
   +---------------------+    +---------------------+    +---------------------+
   | Docker Worker 01..11|    | Docker Worker 12..14|    | Docker Worker 15..16|
   | Bugfix / Feature    |    | Perf / Dedup Roles  |    | Rust Design & Docs  |
   +----------+----------+    +----------+----------+    +----------+----------+
              |                          |                          |
              v                          +-------------+------------+
   +---------------------------------------------------+------------+
   |                LLM-ERGONOMIC VERIFIER HARNESS                  |
   | - --fast: 1%/10% deterministic-per-agent, random-across-VMs    |
   | - Terse stdout (<=4 lines) + single-line `ERROR <reason>` log  |
   | - Hybrid GCC Oracle: GCC builds (1-p) kernel, Claude builds p  |
   | - Pairwise Delta Debugging + Strict CI Full Regression Gate    |
   +----------------------------------------------------------------+
```

## Loop de Agente Único vs. Paralelismo Ingênuo vs. Time de Agentes Particionado por Oráculo

| Dimensão | Agente Autônomo Único | 16 Agentes em Paralelo (Ingênuo) | Time Particionado por Oráculo (Carlini) |
| --- | --- | --- | --- |
| Alvo monolítico (kernel Linux) | Progresso serial lento (1 bug por vez) | Todos os 16 batem no bug #1 e se sobrescrevem | Oráculo GCC entrega a cada agente um arquivo falho aleatório distinto |
| Overhead de coordenação | Nenhum | Conflitos severos nas mesmas linhas | Mínimo: git bare + locks `current_tasks/` + merge autônomo |
| Loop de feedback de testes | Frequentemente travado por logs verbosos e cegueira temporal | 16× computação desperdiçada em suítes lentas e verbosas | Stdout enxuto, logs `ERROR` para grep, `--fast` 1%–10% por agente + gate CI |
| Trajetória da qualidade de código | Apodrecimento de contexto e duplicação crescente | Duplicação acelerada de helpers entre workers | Papéis dedicados a deduplicação, performance, crítica Rust e documentação |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#rag-and-agents** (2026-02-05): Demonstra em fev/2026 que times multiagente com reset de contêiner, locks em git e oráculos diferenciais conseguem escalar código autônomo até 100k LOC (~2.000 sessões, US$ 20 mil), deslocando a principal alavanca de engenharia do texto do prompt para a ergonomia do verificador e do harness.
- **[CONFIRMS] ai-engineering#evaluate-ai-systems** (2026-02-05): Confirma que altas taxas de aprovação funcional (99% nos GCC torture tests) ainda mascaram lacunas não funcionais severas (velocidade abaixo de `-O0`, limite de 60 KB vs. 32 KB no boot real-mode e riscos de segurança não verificados), provando que evals precisam incluir orçamentos não funcionais e auditoria humana.
- **[UPDATES] legacy-code#the-seam-model** (2026-02-05): Estende o Modelo de Seams de Feathers para times de agentes de IA: seams em nível de unidade de compilação permitem misturar um oráculo conhecido (GCC) com código candidato em subconjuntos aleatórios para 16 agentes isolarem bugs distintos simultaneamente.
- **[CONFIRMS] philosophy-design#working-code-isnt-enough** (2026-02-05): Confirma a tese tático vs. estratégico de Ousterhout sob geração de código por IA: sem agentes dedicados à deduplicação e crítica de design em Rust, agentes focados em features reimplementam helpers e batem em um teto tardio de regressões.
