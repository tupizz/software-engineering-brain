# ART-40 · Epidemiologia de core dumps: corrigindo um bug de 18 anos

> Como a análise populacional de um ano de core dumps do Rockset separou corrupção silenciosa de CPU em um host Azure de uma race condition de uma instrução (100 picossegundos) no GNU libunwind.

- **Autor / Organização:** Nathan Bronson (Member of Technical Staff) · OpenAI
- **Publicado em:** 2026-06-30
- **Trilha:** Confiabilidade de Sistemas
- **Fonte Original:** https://openai.com/index/core-dump-epidemiology-data-infrastructure-bug/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/openai-core-dump-epidemiology
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 16/17 extracted (1 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Serviços críticos de infraestrutura de dados em C++ (Rockset dentro do ChatGPT) sofriam mais de uma dúzia de segfaults diários no retorno de funções — alguns retornando para NULL e outros com `%rsp` desalinhado em 8 bytes — nos quais toda hipótese de caso único era refutada por contraexemplos, fazendo os crashes parecerem impossíveis.
- **Público-alvo:** Engenheiros de sistemas, SREs, desenvolvedores de infraestrutura em C++/Rust, comandantes de incidente e arquitetos de confiabilidade que investigam crashes raros em escala de frota, bugs de runtime/ABI ou falhas silenciosas de hardware.
- **Argumento central:** Quando a depuração de caso único ('modo médico') encontra evidências contraditórias, a alavanca mais poderosa não é heroísmo em assembly — é migrar para o 'modo epidemiologista' e construir um conjunto de dados populacional limpo e automatizado sobre todos os artefatos de crash. Dados populacionais limpos separam imediatamente modos de falha misturados, removem contraexemplos contaminados e transformam bugs 'impossíveis' em diagnósticos tratáveis.
- **Progressão:** O artigo avança da forense frustrada em 'modo médico' sobre poucos core dumps em `DocumentTree::updateDocument` e pistas da stack/red zone, para a construção de um pipeline paralelo automatizado de prefixos de core dumps sobre um ano inteiro de falhas ('modo epidemiologista'), separando o Bug #1 (um host físico Azure com corrupção silenciosa de CPU) e suas proteções operacionais, revelando o Bug #2 (uma race de uma instrução / ~100 ps em `_Ux86_64_setcontext` do GNU libunwind), validando sua frequência em frota com estimativa de Fermi, explicando seus 18 anos de latência e correção upstream, e consolidando a lição sobre instrumentação em nível populacional.

### Como Explicar para Humanos

Imagine tentar diagnosticar uma doença misteriosa quando metade dos pacientes tem intoxicação de uma única geladeira quebrada e a outra metade tem uma alergia rara que só dispara quando três hábitos se somam. Examinar um único paciente mais de perto só gera contradições. No instante em que você plota toda a população por localização e data, as duas doenças se separam com clareza — uma aponta direto para um único servidor defeituoso e a outra destrava um bug de 18 anos em uma única instrução de uma biblioteca open-source.

### Como Operacionalizar em LLMs

Aplique este artigo sempre que depurar crashes de produção inexplicáveis ou contraditórios: nunca assuma causa raiz única antes de classificar artefatos de crash na população inteira por assinatura, cluster/região, host físico, uptime da VM e release. Prefira extração automatizada de prefixos de artefatos em vez de consultas frágeis em logs de texto quando stack traces estão corrompidos. Valide janelas de race minúsculas com estimativa de Fermi (janela / período do sinal × taxa de eventos) em vez de descartá-las por intuição, inspecione binários em execução para confirmar qual biblioteca dinâmica venceu a resolução de símbolos e endureça handlers fatais para registrar o estado dos registradores.

## Princípios Centrais

- **Troque o Modo Médico pelo Modo Epidemiologista em Bugs Contraditórios:** Quando toda hipótese plausível para um crash anômalo é refutada por contraexemplos, pare de inspecionar casos individuais e classifique toda a população histórica de crashes para testar se múltiplos bugs distintos estão sendo misturados.
- **Extraia Artefatos de Crash Diretamente Quando Logs Estão Corrompidos:** Bugs de corrupção de pilha destroem justamente os stack traces dos quais os logs de texto dependem; construa pipelines leves e paralelos que leem prefixos de core dumps e registradores de CPU em vez de perseguir regexes ruidosas em logs.
- **Nunca Desreferencie Memória Abaixo de `%rsp` Após Atualizar o Ponteiro de Pilha:** Em unwinding de baixo nível e trocas de contexto, atualizar `%rsp` entrega imediatamente a memória fora da pilha ativa e da red zone de 128 bytes aos frames de sinal do kernel; mesmo uma janela de uma instrução será atingida em escala de frota.
- **Use Estimativa de Fermi Antes de Descartar Races 'Impossivelmente Estreitas':** A intuição humana subestima cronicamente eventos raros multiplicados por taxas de frota; calcule (janela de race / intervalo de interrupção) × taxa de eventos antes de concluir que um bug de 100 picossegundos é raro demais para explicar crashes em produção.
- **Verifique a Ligação em Runtime Empiricamente e Endureça a Telemetria Fatal:** Nunca assuma que regras teóricas de versionamento de símbolos batem com o que o dynamic linker carrega, e aprimore permanentemente handlers de sinal e políticas de ciclo de vida de VMs para que futuras anomalias de hardware ou runtime fiquem visíveis direto nos logs.

---

## 1. Do Modo Médico à Epidemiologia de Core Dumps: Separando Populações de Crash Misturadas

- **Seção original:** First debugging attempt: carefully examining a few core dumps & Doctor or epidemiologist? & Cleaning the data
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/openai-core-dump-epidemiology#epidemiological-crash-analysis

> **Em linguagem simples:** Inspecionar crashes individuais do Rockset em profundidade falhou porque dois bugs sem relação se escondiam sob o mesmo sintoma. Escrever um script paralelo para extrair registradores dos prefixos de core dumps de um ano inteiro separou imediatamente os crashes em dois grupos distintos.

### Teoria Completa e Raciocínio

A OpenAI usa o Rockset — um sistema de dados nativo em nuvem escrito em C++ para busca e analytics em tempo real, adquirido em 2024 — como peça central da infraestrutura de dados em tempo de inferência do ChatGPT (atendendo conectores de sincronização, plugins de dados, índices em streaming de bases de conhecimento e busca em conversas). A camada de execução em C++ entrega alto controle da CPU e baixo uso de memória, mas sem segurança de memória. Quando ocorre um crash, o handler de sinais fatais da biblioteca folly registra um stack trace e envia o core dump para o Azure Blob Storage. Embora todas as folhas de processamento de queries sejam replicadas para minimizar impacto ao cliente, cada segfault representa um bug que precisa ser resolvido para cumprir as metas de confiabilidade.

Os crashes pareciam profundamente anômalos: uma função C++ normal terminava e retornava para um endereço não executável, levando o kernel a interromper o processo. A maioria aparecia em `DocumentTree::updateDocument` — um método grande com muito inlining — sugerindo que `updateDocument` havia chamado uma função desconhecida `X` cuja pilha fora corrompida antes do retorno. Duas variações apareciam: em alguns cores, o slot do endereço de retorno de `X` era `NULL`; em outros, o próprio registrador `%rsp` estava desalinhado em 8 bytes sem nenhum inline assembly, `setcontext` ou `longjmp` (nenhum usado pelo código da aplicação). Consultas em logs falhavam com falsos positivos e falsos negativos porque a corrupção de pilha destrói ou omite os stack traces logados, o ambiente de staging com ASAN nada capturava e a inspeção manual não escalava. Pior: como havia crashes em múltiplas regiões e tipos de hardware, o time descartou prematuramente falhas de hardware e gastou dias reconstruindo um único crash de `%rsp` desalinhado sob a premissa falsa de uma única causa raiz.

A virada foi conceitual: sair do 'modo médico' (diagnóstico exaustivo de um único paciente/core) para o 'modo epidemiologista' (procurar na população inteira correlações com datas de release, SKUs de hardware, regiões, versões de kernel ou subgrupos distintos). Como core dumps completos são pesados e a triagem manual não escala, o time usou o ChatGPT para escrever um script automatizado que baixava apenas um prefixo de cada arquivo de core, extraía os registradores de CPU, filtrava falsos positivos conhecidos usando os logs e rotulava cada crash como `return-to-null`, `misaligned-stack` ou `other`. Rodar esse script em paralelo sobre todos os core dumps de produção do Rockset do último ano produziu um conjunto de dados populacional limpo.

Ao plotar os resultados por cluster do Rockset (#1 a #7) ao longo de ~70 dias, duas populações completamente separadas saltaram aos olhos. Os crashes `return-to-null` espalhavam-se por vários clusters (mais concentrados nos clusters 2, 3 e 6, intermitentes no 4, presentes no 7 e 1, ausentes no 5) e regiões geográficas, com aumento recente sem data de início nítida nem fronteira clara de infraestrutura. Em contraste absoluto, os crashes `misaligned-stack` ocorriam exclusivamente em uma única região (apenas no cluster 1), com início abrupto por volta do dia 55 até ~dia 67, nunca em nós rodando há muito tempo e atingindo múltiplas VMs Azure — padrão clássico de uma única máquina física defeituosa corrompendo qualquer VM Azure alocada nela. Misturar essas duas populações havia feito contraexemplos de um bug derrubarem todas as teorias corretas sobre o outro.

### Princípio e Regra

- **Estratificação Populacional Precede a Forense Profunda:** Quando um crash recorrente resiste ao diagnóstico de caso único por causa de contraexemplos conflitantes, construa primeiro um dataset automatizado de classificação sobre todos os artefatos históricos de crash e estratifique por assinatura, cluster, host, uptime e release. *(A dedução de caso único assume homogeneidade; se duas falhas raras se sobrepõem no tempo ou em funções quentes, dados populacionais limpos são a única forma confiável de evitar contaminação cruzada entre hipóteses.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O Rockset (adquirido pela OpenAI em 2024) sustenta busca em conversas, plugins de dados e conectores de sincronização do ChatGPT com atualizações em streaming; sua camada de execução C++ usa o fatal signal handler da folly e sobe core dumps para o Azure Blob Storage; folhas de query são replicadas.
- Os crashes exibiam dois sintomas pós-retorno concentrados em `DocumentTree::updateDocument`: slot de endereço de retorno `NULL` ou `%rsp` desalinhado em 8 bytes (sem uso de inline assembly, `setcontext` ou `longjmp`); o staging com ASAN não pegou o bug; buscas em logs tinham falsos positivos e falsos negativos.
- O time descartou hardware inicialmente porque havia crashes em várias regiões e tipos de hardware, e perdeu dias mergulhando em um único crash de `%rsp` desalinhado assumindo causa raiz única.
- O ChatGPT gerou um script para baixar um prefixo de cada arquivo de core, extrair registradores de CPU, filtrar falsos positivos pelos logs e classificar crashes (`return-to-null`, `misaligned-stack`, `other`); rodá-lo em paralelo em um ano inteiro de cores de produção separou as duas populações (confirmado no gráfico de Clusters 1–7 / 70 dias).

**O que inferimos para engenharia:**
- Baixar apenas o cabeçalho/prefixo ELF do core (onde segmentos `PT_NOTE` armazenam os registradores `NT_PRSTATUS`) reduz transferência e custo computacional em ordens de grandeza — transformando um arquivo de terabytes em uma varredura paralela de poucos minutos.
- Mesmo quando réplicas garantem alta disponibilidade ao usuário final, tolerar silenciosamente segfaults de 'baixo impacto' adia a descoberta de defeitos compostos (hardware + races de biblioteca) até que eles colidam.

*O blueprint abaixo de classificador paralelo de prefixos ELF de core dumps é uma criação original ilustrando como operacionalizar o pipeline epidemiológico da OpenAI usando range requests HTTP e leitura de `PT_NOTE`.*

### Exemplo Prático (Exemplo Criado para Ensino): Classificador Paralelo de Registradores via Prefixo ELF de Core Dump

- **Cenário:** Seu serviço em C++ envia milhares de core dumps de 10 GB para object storage ao longo de um ano, e stack traces corrompidos tornam a agregação por logs de texto não confiável.
- **Implementação:** Busque apenas os primeiros 256 KB (contendo o cabeçalho ELF e as notas `NT_PRSTATUS` de registradores) via range reads em paralelo, extraia `%rip`, `%rsp` e `%rbp`, cruze com metadados de nó/cluster/uptime e classifique cada crash deterministicamente.

```text
# Conceptual Python worker for parallel core-prefix epidemiology
from concurrent.futures import ThreadPoolExecutor

def classify_core_prefix(blob_url, meta, log_filter):
    if log_filter.is_known_false_positive(meta.crash_id):
        return None
    prefix = fetch_http_range(blob_url, start=0, end=262144)  # 256 KB ELF + PT_NOTE
    regs = parse_elf_nt_prstatus_x86_64(prefix)
    if regs.rip == 0:
        label = "return-to-null"
    elif (regs.rsp & 0xF) != 0 and abs(regs.rbp - regs.rsp) % 16 == 8:
        label = "misaligned-stack"
    else:
        label = "other"
    return {
        "ts": meta.timestamp, "cluster": meta.cluster, "region": meta.region,
        "host_id": meta.physical_host, "vm_age_h": meta.vm_uptime_hours,
        "label": label, "rip": hex(regs.rip), "rsp": hex(regs.rsp)
    }
```

- **Resultado:** Classifica milhares de core dumps históricos de vários GB em minutos, expondo agrupamentos por região, host físico ou data de release invisíveis na inspeção de um único core.

### Como Aplicar Passo a Passo

1. Audite se suas hipóteses atuais têm contraexemplos conflitantes; se houver duas ou mais pistas mutuamente contraditórias, teste explicitamente a existência de múltiplas populações de bugs.
2. Escreva um script paralelo leve que leia apenas o prefixo de cabeçalho/registradores dos core dumps (ou minidumps) armazenados em vez de baixar imagens completas de memória ou garimpar logs corrompidos.
3. Cruze cada assinatura classificada com dimensões de infraestrutura: cluster, região, ID de host físico, SKU de hardware, uptime/idade da VM, versão do kernel e SHA da release do binário.
4. Plote a contagem de crashes por assinatura ao longo do tempo e das dimensões de infraestrutura antes de voltar à depuração profunda em cada grupo separado.

- **Onde usar:** Crashes de produção em escala de frota, segfaults intermitentes, corrupção de memória, panics de kernel ou qualquer heisenbug em que a análise individual encontra contraevidências contraditórias.
- **Quando evitar:** Bugs determinísticos reproduzíveis localmente com stack traces limpos e regressão clara em um único commit, nos quais `git bisect` ou um debugger local resolvem o problema em minutos.
- **Verificação:** Confirme que cada grupo classificado de crashes apresenta perfil temporal/de infraestrutura internamente consistente (ou se divide limpo em subgrupos) sem contraexemplos contraditórios não explicados.

### Trade-Offs

- **Investir em um pipeline de análise de core dumps vs. continuar mergulhos manuais no gdb?** Construir um script paralelo de extração de prefixos custa algumas horas iniciais (aceleradas por LLMs), enquanto inspeção manual no gdb parece mais rápida no dia 1, mas queima dias perseguindo teorias unificadas falsas quando dois bugs se sobrepõem.
- **Extração de prefixo de core dump vs. classificação por regex em logs de texto?** Logs de texto já estão indexados e são baratos de consultar, mas a corrupção de pilha destrói os stack traces dos quais os logs dependem — gerando falsos positivos e negativos — enquanto prefixos de core preservam o estado exato dos registradores.

### Erros Comuns e Anti-Padrões

- Assumir que a navalha de Occam garante causa raiz única quando dois modos de falha raros compartilham uma função quente (`DocumentTree::updateDocument`) e sintomas terminais parecidos.
- Descartar falhas de hardware prematuramente só porque há crashes em múltiplas regiões antes de verificar se todas as assinaturas ocorrem nessas regiões.

### Conexões no Cérebro

- **[updates] pragmatic-programmer** (the-basic-tools): Estende a disciplina de depuração de O Programador Pragmático da dedução de reprodução única para triagem populacional automatizada quando múltiplos defeitos raros se sobrepõem em frotas de produção.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirma que telemetria estruturada e mensurável — não intuição ad-hoc — é necessária para governar características de confiabilidade em escala.

---

## 2. Forense da Red Zone x86_64, Contabilização de CPU por Sinais e Isolamento de Corrupção Silenciosa de Hardware

- **Seção original:** Clues from the stack & Bug #1: the bad host
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/openai-core-dump-epidemiology#stack-forensics-and-bad-hardware

> **Em linguagem simples:** Frame pointers e a red zone de 128 bytes do AMD64 preservaram histórico suficiente da pilha desempilhada para mostrar `%rsp` se deslocando no meio de funções simples sem explicação em software. Os dados populacionais rastrearam esses crashes a um único host físico Azure defeituoso — e removê-lo destravou o bug real de software.

### Teoria Completa e Raciocínio

Entender crashes pós-retorno em Linux `x86_64` dependeu de dois invariantes de baixo nível. Primeiro, o Rockset é compilado com `-fno-omit-frame-pointer`, garantindo que `%rbp` sempre aponte para o frame ativo e que chamadores formem uma lista encadeada de frame pointers salvos. Segundo, a ABI System V AMD64 reserva 128 bytes imediatamente abaixo de `%rsp` como 'red zone', e o kernel Linux garante por contrato não sobrescrever esses 128 bytes ao entregar um sinal. Como o fatal signal handler de `SIGSEGV` da folly executa diretamente na pilha da thread que caiu, ele sobrescreve frames inativos (já retornados) abaixo do frame ativo — exceto os 128 bytes protegidos da red zone. Essa janela preservada permitiu inspecionar o cabeçalho recém-desempilhado de `FUNC X` (com seu `SAVED FRAME PTR %RBP` intacto, mas seu `RETURN ADDRESS` corrompido para `NULL`, ou `%rsp` deslocado em 8 bytes).

Um core de pilha desalinhada envolvia apenas funções muito pequenas e simples, provando que `%rsp` desalinhou no meio da execução, chamadas subsequentes ainda funcionaram e o crash só ocorreu quando a função ativa tentou retornar — sem exceções, inline assembly, `setcontext` nem `longjmp` naqueles caminhos. Isso empurrou a suspeita para o kernel Linux porque o Rockset usa sinais POSIX muito mais intensamente que programas comuns. Para executar cargas de alto QPS com eficiência, o Rockset divide queries em muitas tarefas leves que trocam dados em um pool compartilhado de threads, tornando difícil contabilizar a CPU por query. Para resolver isso, o Rockset criou o `coarse_thread_cputime_clock`: uma aproximação de `clock_gettime(CLOCK_THREAD_CPUTIME_ID, ...)` barata o suficiente para ser amostrada em cada fronteira de tarefa. Ele usa a API `timer_create` do Linux para agendar a entrega periódica de `SIGUSR2` a cada poucos milissegundos de tempo de CPU acumulado, momento em que o handler atualiza uma variável thread-local. Mesmo que muitas tarefas individuais terminem sem ver o relógio grosso avançar durante sua execução, somar todos os deltas das tarefas de uma query produz uma estimativa não enviesada do tempo real de CPU da query. Ainda assim, auditorias de relatórios de bugs, código do kernel, patches específicos do Azure e testes de estresse nada encontraram.

Os dados populacionais resolveram o Bug #1 na hora. Com a lista limpa de nós Kubernetes e timestamps do grupo `misaligned-stack`, a OpenAI rastreou todos os crashes de `%rsp` desalinhado para um único host físico Azure — uma máquina cuja CPU simplesmente fazia aritmética incorreta de forma silenciosa. Mesmo após várias semanas de testes de estresse controlados nesse host isolado, a corrupção de registradores não pôde ser reproduzida; contudo, assim que o host foi colocado em denylist e retirado de serviço, os crashes de pilha desalinhada desapareceram por completo.

Fundamentalmente, a OpenAI não parou na remoção de um servidor, pois falhas silenciosas de hardware certamente voltarão a ocorrer em frotas grandes. Eles implementaram três defesas sistêmicas: (1) aprimoraram o fatal signal handler da folly para incluir o estado dos registradores nos logs de crash, permitindo detectar recorrências sem precisar abrir core dumps; (2) alteraram o plano de controle para reutilizar VMs na maior parte do tempo em vez de reciclá-las continuamente, facilitando muito atribuir falhas a nós físicos ruins; e (3) atualizaram runbooks e modelos mentais do time para contemplar corrupção silenciosa de CPU. Igualmente decisivo, isolar o Bug #1 derrubou os falsos contraexemplos que haviam levado o time a descartar unwinding de exceções C++: todos os crashes em caminhos sem exceções vinham do host defeituoso, e todos os cores `return-to-null` restantes ocorriam durante unwinding de exceções.

### Princípio e Regra

- **Trate Corrupção Silenciosa de Hardware como Fenômeno Esperado em Frota:** Projete telemetria de crashes e políticas de ciclo de vida de VMs de modo que anomalias de um único host físico apareçam direto nos logs e possam ser colocadas em quarentena sem exigir reprodução determinística em stress test. *(Em escala de nuvem, cálculos silenciosamente incorretos de CPU ocorrem de forma intermitente e frequentemente escapam de semanas de testes de estresse; atribuição rápida ao host e denylist impedem que silício defeituoso contamine tanto a produção quanto a depuração de software.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O Rockset compila com `-fno-omit-frame-pointer` (encadeando chamadores via `%rbp`); no Linux `x86_64`, a ABI System V AMD64 reserva uma red zone de 128 bytes abaixo de `%rsp` que o kernel promete não sobrescrever ao entregar sinais, preservando parte dos frames desempilhados quando o handler `SIGSEGV` da folly roda na pilha do crash.
- `coarse_thread_cputime_clock` aproxima `clock_gettime(CLOCK_THREAD_CPUTIME_ID, ...)` de forma barata o suficiente para amostrar em cada fronteira de tarefa entre tarefas leves multiplexadas num pool compartilhado de threads: usa `timer_create` para disparar `SIGUSR2` a cada poucos milissegundos de CPU acumulada, atualizando um valor thread-local no handler; mesmo que muitas tarefas individuais terminem sem ver o relógio grosso avançar durante a execução, somar todos os deltas produz uma estimativa não enviesada do tempo real de CPU da query.
- A correlação limpa de nós Kubernetes e timestamps rastreou todos os crashes de pilha desalinhada a um único host físico Azure; semanas de testes de estresse não reproduziram a corrupção, mas colocar o host em denylist eliminou os crashes.
- Três melhorias sistêmicas: registrar estado de registradores no fatal signal handler da folly, reutilizar VMs em vez de reciclá-las no control plane para facilitar detecção de nós ruins e atualizar runbooks/modelos mentais. Isolar o host ruim invalidou todos os contraexemplos sem exceções.

**O que inferimos para engenharia:**
- Reciclagem agressiva de VMs em planos de controle na nuvem destrói ativamente o sinal estatístico de bugs silenciosos de hardware ao espalhar falhas de um único host defeituoso por muitas identidades efêmeras de VM.
- Configurar uma pilha alternativa de sinal (`sigaltstack` + `SA_ONSTACK`) para handlers fatais pode proteger ainda mais frames inativos abaixo de `%rsp` contra sobrescrita no `SIGSEGV`, ampliando a visibilidade forense além de 128 bytes.
- A amostragem periódica de tempo de CPU permanece não enviesada apesar das tarefas com delta zero porque as fronteiras das tarefas caem em fase aleatória em relação ao tick do timer: tarefas que terminam entre ticks registram 0 enquanto tarefas que cruzam um tick absorvem o intervalo completo do tick, fazendo a soma dos deltas de uma query igualar o tempo real de CPU em esperança matemática sem pagar uma syscall `clock_gettime` por tarefa.

*O blueprint abaixo de log de registradores em fatal signal handler e regra de quarentena de host defeituoso é uma criação original ilustrando a estratégia de endurecimento pós-incidente da OpenAI.*

### Exemplo Prático (Exemplo Criado para Ensino): Dump Async-Signal-Safe de Registradores e Regra de Quarentena de Host Ruim

- **Cenário:** Sua frota C++ roda em VMs na nuvem e você quer que anomalias silenciosas de CPU/registradores acionem quarentena automática de host direto pelos logs — sem baixar core dumps manualmente.
- **Implementação:** No handler fatal `SA_SIGINFO`, formate os registradores chave a partir de `ucontext_t` usando chamadas `write()` async-signal-safe junto com metadados de host/VM, e rode um detector em streaming que sinaliza qualquer host físico exibindo invariantes impossíveis de registradores (como `%rsp` desalinhado no retorno).

```text
// Inside SA_SIGINFO fatal handler (async-signal-safe hex formatting only)
void log_fatal_registers(int sig, siginfo_t* info, void* uctx_raw) {
  const auto* uctx = static_cast<const ucontext_t*>(uctx_raw);
  const auto& g = uctx->uc_mcontext.gregs;
  // Emit structured line to stderr/log fd without malloc:
  // FATAL_REGS sig=11 rip=0x... rsp=0x... rbp=0x... rsp_mod16=8 host=<node_id>
  write_fatal_regs_safe(sig, g[REG_RIP], g[REG_RSP], g[REG_RBP], info->si_addr);
}

# Fleet anomaly detector rule (logs-only, no core dump required):
# IF count(rsp_mod16 != expected_alignment AND host == H over 24h) >= 2
#    AND other_hosts_rate == 0:
# THEN cordon_and_denylist(host=H, reason="suspected-silent-cpu-corruption")
```

- **Resultado:** Expõe corrupção silenciosa de registradores de hardware diretamente nos logs estruturados em poucas horas e isola hosts ruins automaticamente, preservando sinal limpo para depuração de software.

### Como Aplicar Passo a Passo

1. Compile binários críticos de produção em C++ com `-fno-omit-frame-pointer` para que o encadeamento de frames permaneça legível mesmo sob corrupção de pilha.
2. Estenda handlers de sinais fatais (`SA_SIGINFO`) para emitir snapshots async-signal-safe dos registradores (`%rip`, `%rsp`, `%rbp`, endereço da falha) diretamente nos logs de crash.
3. Prefira reutilizar VMs em vez de reciclá-las sem necessidade no control plane (ou registre o identificador do host físico/hypervisor subjacente) para que anomalias repetidas se acumulem em uma identidade atribuível.
4. Atualize runbooks de incidente para verificar localização em host único antes de gastar dias perseguindo bugs impossíveis em userspace, e coloque hosts suspeitos em quarentena por concentração estatística mesmo se stress tests passarem.

- **Onde usar:** Grandes frotas nativas (C++/Rust/Go) hospedadas em nuvem onde erros silenciosos de hardware (núcleos mercuriais / corrupção silenciosa) têm probabilidade não nula em escala.
- **Quando evitar:** Não culpe o hardware prematuramente quando crashes se distribuem uniformemente por dezenas de hosts físicos, regiões e SKUs de CPU sem concentração em um host específico.
- **Verificação:** Dispare um crash controlado em staging e verifique se os logs fatais incluem valores hexadecimais exatos de `%rip`, `%rsp` e `%rbp` além dos identificadores de nó/host sem precisar baixar o core dump.

### Trade-Offs

- **Reutilizar VMs vs. reciclar VMs efêmeras com frequência?** Reciclagem frequente mitiga vazamentos lentos de memória e drift de configuração, mas apaga sinais de afinidade de host que expõem silício defeituoso; reutilizar VMs torna a detecção de nós ruins muito mais rápida na camada de controle da aplicação.
- **Manter `-fno-omit-frame-pointer` em produção vs. liberar `%rbp` para otimização do compilador?** Manter frame pointers custa um overhead mínimo de CPU (tipicamente ~1–2%), mas viabiliza profiling em produção e forense de pilhas corrompidas quando metadados DWARF sozinhos não bastam.

### Erros Comuns e Anti-Padrões

- Recusar-se a colocar em denylist um host físico estatisticamente implicado até conseguir reproduzir deterministicamente a corrupção silenciosa de CPU com um teste de estresse sintético.
- Deixar handlers de sinais fatais registrando apenas stack traces simbolizados — que somem ou se corrompem justamente em crashes de pilha — sem o estado bruto dos registradores de CPU.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirma Paranoia Pragmática: nem mesmo o silício da CPU tem garantia de infalibilidade em escala de nuvem — telemetria defensiva e runbooks de quarentena precisam antecipar falhas 'impossíveis'.
- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Reforça a análise sistemática de risco operacional: remover um host ruim é apenas remediação, enquanto log de registradores e reutilização de VMs alteram a detectabilidade estrutural de futuros riscos de hardware.

---

## 3. Por Dentro do Bug #2: Surpresas de Ligação Dinâmica e a Race de 1 Instrução no GNU libunwind

- **Seção original:** Exception handling is a dynamic control transfer & Undoing one last assumption & Bug #2: the libunwind bug & Why the cores masked as ordinary bad returns
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/openai-core-dump-epidemiology#libunwind-single-instruction-race

> **Em linguagem simples:** O binário do Rockset resolveu inesperadamente o unwinding de exceções C++ para o GNU libunwind em vez do libgcc. Em `_Ux86_64_setcontext`, o libunwind atualizava `%rsp` uma instrução antes de ler o `%rip` alvo de uma `ucontext_t` na pilha — expondo-a à sobrescrita pelo `SIGUSR2` — e depois usava `push` + `retq`, disfarçando o unwind corrompido como um retorno normal de função inválido.

### Teoria Completa e Raciocínio

Removidos os contraexemplos do host defeituoso, todos os crashes `return-to-null` restantes ocorriam durante unwinding de exceções C++. Quando o C++ executa `throw`, o código compilado chama rotinas auxiliares de runtime que percorrem a pilha, leem metadados DWARF emitidos pelo compilador para localizar destrutores (handlers de limpeza) e blocos `catch`, e transferem o controle dinamicamente ao frame destino desempilhando todos os frames intermediários (incluindo os das próprias rotinas auxiliares). Operacionalmente, isso se assemelha mais a `longjmp` ou troca de fiber do que a um retorno comum: registradores callee-saved, `%rbp` e `%rsp` precisam ser restaurados. Inspecionar binários em execução também revelou uma surpresa de ligação: o Rockset linkava tanto contra `libgcc` quanto contra GNU `libunwind` e, embora o time esperasse que `libgcc` vencesse pelas regras de versionamento de símbolos, o dynamic linker havia escolhido o GNU `libunwind`.

Relaxar uma última premissa resolveu o mistério: em vez de uma função comum retornando para um slot corrompido na pilha, o crash podia ser uma transferência de controle de unwind — uma restauração de registradores estilo `setcontext` — cujo ponteiro de instrução destino virava `NULL` antes de a transferência terminar. Ler o código-fonte do GNU `libunwind` confirmou o mecanismo: o unwinder sintetiza uma struct `ucontext_t` na pilha dentro de um dos frames sendo desempilhados, preenche o estado desejado de registradores para o handler de limpeza e passa seu ponteiro em `%rdi` para a rotina assembly interna `_Ux86_64_setcontext`.

As últimas seis instruções de `_Ux86_64_setcontext` (linhas 74–82) escancararam o defeito exato. A linha 74 executa `mov UC_MCONTEXT_GREGS_RSP(%rdi), %rsp`, movendo `%rsp` para a nova base da pilha ativa. Nesse instante exato, a struct `ucontext_t` apontada por `%rdi` deixa de pertencer à pilha ativa (e sai da red zone de 128 bytes), deixando de ser protegida contra o kernel. Se um sinal como o frequente `SIGUSR2` do Rockset chegar logo após a linha 74 e antes de a linha 77 executar `mov UC_MCONTEXT_GREGS_RIP(%rdi), %rcx`, o kernel Linux constrói o frame do sinal em `%rsp - 128` — sobrescrevendo a memória obsoleta da `ucontext_t` apontada por `%rdi` e corrompendo o `%rip` restaurado (que nos crashes do Rockset virava `NULL`).

As instruções seguintes de `_Ux86_64_setcontext` explicam também a ilusão de ótica que confundiu o time por dias: como `setcontext` precisa restaurar todos os registradores inclusive `%rdi`, ele não pode usar `%rdi` no salto final. Em vez disso, a linha 77 carrega `UC_MCONTEXT_GREGS_RIP(%rdi)` em `%rcx`, a linha 78 executa `push %rcx` para gravar o endereço alvo na nova pilha, as linhas 80–81 restauram `%rcx` e `%rdi`, e a linha 82 executa `retq` para consumir esse endereço e saltar. Assim, o que parecia nos core dumps 'o slot de endereço de retorno da função X foi sobrescrito in-place com NULL' era na verdade o unwinder empilhando propositalmente um endereço de retorno sintetizado após sua `ucontext_t` de origem já ter sido sobrescrita por um sinal.

### Princípio e Regra

- **Conclua Todas as Leituras na Pilha Antes de Avançar `%rsp`:** Em qualquer rotina assembly de troca de contexto ou unwinding de pilha, leia todos os valores necessários do estado alocado na pilha (ou copie-os para a pilha destino) antes de mover `%rsp` além daquela memória, ou mascare sinais assíncronos durante a transição. *(Sinais POSIX assíncronos podem disparar entre quaisquer duas instruções; assim que `%rsp` sobe acima de uma struct na pilha fora da red zone de 128 bytes, o kernel tem permissão contratual para sobrescrever aquela memória com um frame de sinal.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O Rockset linkava contra `libgcc` e GNU `libunwind`; apesar de o time esperar que `libgcc` vencesse por regras de versionamento de símbolos, inspecionar binários em execução mostrou que o dynamic linker escolheu GNU `libunwind`.
- O GNU `libunwind` sintetiza uma `ucontext_t` em um frame de pilha sendo desempilhado e passa `%rdi` apontando para ela em `_Ux86_64_setcontext`.
- Últimas 6 instruções exatas de `_Ux86_64_setcontext` (L74–L82): `mov UC_MCONTEXT_GREGS_RSP(%rdi),%rsp`, `mov UC_MCONTEXT_GREGS_RIP(%rdi),%rcx`, `push %rcx`, `mov UC_MCONTEXT_GREGS_RCX(%rdi),%rcx`, `mov UC_MCONTEXT_GREGS_RDI(%rdi),%rdi`, `retq`.
- Mover `%rsp` na linha 74 expõe a `ucontext_t` de `%rdi` à criação do frame de sinal em `%rsp-128` antes de a linha 77 ler `%rip`; empilhar `%rcx` e retornar via `retq` disfarçou a transferência de unwind corrompida como um retorno normal de função inválido.

**O que inferimos para engenharia:**
- Observe que as linhas 80–81 (`mov UC_MCONTEXT_GREGS_RCX(%rdi), %rcx` e `mov UC_MCONTEXT_GREGS_RDI(%rdi), %rdi`) também leem de `%rdi` após `%rsp` ser atualizado — ou seja, a restauração de `%rcx` e `%rdi` também fica exposta à sobrescrita por sinal, embora corromper `%rip` cause o segfault imediato de retorno para NULL.
- Gravar o `%rip` alvo (e os registradores salvos) na pilha destino ANTES de atualizar `%rsp` — usando um registrador temporário para o novo ponteiro de pilha e só alterando `%rsp` depois de concluir todas as leituras de `%rdi` — elimina a janela vulnerável sem pagar o overhead de syscalls como `sigprocmask`.

*A comparação assembly abaixo reproduz exatamente as 6 linhas com bug do artigo ao lado de um padrão original seguro contra sinais mostrando como fechar a janela de leitura pós-`%rsp` e verificar a resolução real de símbolos em runtime.*

### Exemplo Prático (Exemplo Criado para Ensino): Fechando a Janela de `_Ux86_64_setcontext` e Auditando o Unwinder em Runtime

- **Cenário:** Você mantém um runtime/unwinder de baixo nível em Linux x86_64 que coexiste com sinais POSIX frequentes (`SIGUSR2`/`SIGPROF`), e também quer verificar qual unwinder (`libgcc` vs `libunwind`) seu binário de produção realmente vincula.
- **Implementação:** Escreva todos os valores lidos de `ucontext_t` na pilha destino ANTES de trocar `%rsp` (para que `%rdi` nunca seja desreferenciado após mover `%rsp`), e audite o binding real de símbolos com `LD_DEBUG=bindings` ou `gdb`.

```text
# BUGGY (GNU libunwind _Ux86_64_setcontext L74-L82):
#   mov  UC_MCONTEXT_GREGS_RSP(%rdi), %rsp   # <-- Window OPENS: ucontext_t now below %rsp!
#   mov  UC_MCONTEXT_GREGS_RIP(%rdi), %rcx   # <-- SIGUSR2 here clobbers (%rdi) via %rsp-128!
#   push %rcx
#   mov  UC_MCONTEXT_GREGS_RCX(%rdi), %rcx
#   mov  UC_MCONTEXT_GREGS_RDI(%rdi), %rdi
#   retq

# SIGNAL-SAFE PATTERN (stage on target stack BEFORE updating %rsp):
  mov  UC_MCONTEXT_GREGS_RSP(%rdi), %rax   # %rax = target stack pointer (old %rsp still active)
  sub  $24, %rax                           # reserve 3 slots on destination stack
  mov  UC_MCONTEXT_GREGS_RIP(%rdi), %rcx
  mov  %rcx, 16(%rax)                      # slot 2: return address
  mov  UC_MCONTEXT_GREGS_RCX(%rdi), %rcx
  mov  %rcx,  8(%rax)                      # slot 1: saved %rcx
  mov  UC_MCONTEXT_GREGS_RDI(%rdi), %rcx
  mov  %rcx,  0(%rax)                      # slot 0: saved %rdi
  mov  %rax, %rsp                          # atomic switch: zero reads from %rdi after this!
  pop  %rdi
  pop  %rcx
  retq

# Verify actual unwinder resolved at runtime (never guess symbol versioning):
LD_DEBUG=bindings ./my_service 2>&1 | grep -E '_Unwind_Resume|_Unwind_RaiseException'
```

- **Resultado:** Elimina todas as leituras de memória da `ucontext_t` desempilhada após a transição de `%rsp` e garante que binários de produção vinculem a implementação de unwinder pretendida.

### Como Aplicar Passo a Passo

1. Audite binários C++ nativos linkados com múltiplas bibliotecas de runtime/profiling usando `LD_DEBUG=bindings`, `nm -D` ou `gdb info symbol _Unwind_RaiseException` ao vivo para confirmar qual unwinder realmente resolve.
2. Elimine ligação dupla acidental de `libgcc` e GNU `libunwind` (ou fixe explicitamente `libgcc` / `libunwind` corrigido) nas flags e ordem de linkagem.
3. Ao escrever ou auditar código assembly de troca de contexto, fibers, corrotinas ou trampolins de unwind, verifique se nenhuma leitura de memória na pilha ocorre depois que `%rsp` sobe acima dela.
4. Inclua testes de estresse com tempestade de sinais assíncronos (combinando loops densos de exceções com timers frequentes de `SIGUSR2`/`SIGPROF`) no CI de qualquer biblioteca de runtime de baixo nível.

- **Onde usar:** Serviços nativos em C++/Rust que usam exceções, corrotinas/fibers com pilha própria, profilers/timers via sinais (`SIGPROF`/`SIGUSR2`) ou bibliotecas de unwinding de terceiros no Linux.
- **Quando evitar:** Runtimes gerenciados de alto nível sem handlers nativos de sinal nem unwinders de exceção C++ — embora o princípio de verificar ligação dinâmica ainda valha para extensões nativas FFI.
- **Verificação:** Inspecione um binário compilado para produção com `LD_DEBUG=bindings` ou `gdb` para confirmar que `_Unwind_RaiseException` / `_Unwind_Resume` resolvem exclusivamente para a biblioteca esperada (`libgcc_s` ou `libunwind` corrigido).

### Trade-Offs

- **Escrever registradores na pilha destino vs. mascarar sinais com `sigprocmask` durante o unwind?** Gravar os valores na pilha destino antes de atualizar `%rsp` roda 100% em userspace e custa poucos nanossegundos, enquanto `sigprocmask` adiciona duas syscalls ao kernel por unwind — proibitivo sob 10⁴ exceções/segundo.
- **GNU `libunwind` vs. unwinder do `libgcc` para exceções C++?** O GNU `libunwind` frequentemente entra transitivamente por profilers/amostradores de pilha, mas o unwinder do `libgcc` evitava essa race de sinal e recebeu otimizações substanciais de contenção de locks críticas ao escalar para VMs grandes com muitos núcleos.

### Erros Comuns e Anti-Padrões

- Assumir que regras teóricas de versionamento de símbolos garantem qual símbolo duplicado vence no carregamento sem inspecionar o binário em execução.
- Tratar um endereço de retorno `NULL` em um frame desempilhado como prova de buffer overflow in-place sem considerar transferências dinâmicas de controle (`retq` dentro de `setcontext`/unwinders).

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (concurrency): Demonstra que a entrega de sinais POSIX é concorrência oculta em uma única thread: qualquer transição não atômica de invariante (mesmo uma lacuna de 1 instrução) pode ser preemptada e corrompida.
- **[updates] legacy-code** (understanding-unfamiliar-code): Atualiza estratégias para diagnosticar código de dependências desconhecidas: sempre verifique bindings dinâmicos em runtime e leia o assembly upstream quando invariantes de runtime falham.

---

## 4. Validação por Fermi de uma Race de 100 Picossegundos, Ativação Multiplicativa e Resolução

- **Seção original:** A single-instruction race window & Why did the libunwind bug appear now?
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/openai-core-dump-epidemiology#fermi-math-and-latent-bug-activation

> **Em linguagem simples:** Uma race de uma única instrução (~100 ps) parece rara demais para causar >12 crashes/dia, até a conta de Fermi mostrar que 10⁴ exceções/s de backpressure × chance de 10⁻⁸ equivale a um crash a cada poucas horas por host ocupado. Um bug de 18 anos só apareceu depois que adicionar `timer_getoverrun` aumentou a pilha do handler `SIGUSR2` o suficiente para atingir a memória obsoleta de `ucontext_t`.

### Teoria Completa e Raciocínio

A janela de race em `_Ux86_64_setcontext` tem literalmente uma instrução de largura: um sinal precisa chegar depois que `%rsp` é atualizado e antes que a instrução imediatamente seguinte leia `%rip`. Como CPUs superescalares out-of-order modernas executam várias instruções simples por ciclo de clock, essa janela mede cerca de 100 picossegundos (10⁻¹⁰ segundos). Intuitivamente, uma race de 100 picossegundos parecia absurdamente rara para explicar mais de uma dúzia de crashes `return-to-null` por dia na frota do Rockset.

A estimativa de Fermi derrubou a intuição na hora. Com janela vulnerável na ordem de 10⁻¹⁰ segundos e `SIGUSR2` entregue a cada ~10⁻² segundos de tempo de CPU, cada handler de limpeza ou bloco `catch` tem probabilidade de ~10⁻⁸ de perder a corrida. Como o Rockset usa exceções C++ em seu mecanismo interno de backpressure de ingestão, um único host sobrecarregado pode lançar na ordem de 10⁴ exceções por segundo. Multiplicando essas taxas, obtém-se um MTBF de 1 / (10⁻⁸ × 10⁴) = 10⁴ segundos — aproximadamente um crash a cada poucas horas em um único host sobrecarregado. Em escala de frota, isso explica com folga mais de uma dúzia de crashes diários.

O mesmo raciocínio explicou por que um bug com mais de 18 anos — presente na primeira versão `x86_64` do GNU `libunwind` com suporte a exceções C++ — só se tornou operacionalmente visível agora. A taxa de crashes cresce proporcionalmente ao produto de três eixos independentes: taxa de exceções lançadas, taxa de entrega de sinais e consumo de pilha do signal handler. O Rockset era atípico nos três: altas taxas de exceção para backpressure normal de sobrecarga, entregas incomumente frequentes de `SIGUSR2` pelo `coarse_thread_cputime_clock` e uma mudança recente no mesmo ano adicionando uma chamada a `timer_getoverrun` dentro do handler de `SIGUSR2` (para contabilizar sinais mesclados). Essa terceira mudança aumentou o uso de pilha do handler o suficiente para alcançar e sobrescrever a `ucontext_t` obsoleta; antes de `timer_getoverrun`, zero crashes eram observados, e depois a taxa permaneceu baixa até o aumento de carga estressar o backpressure e empurrar o produto dos três fatores acima do limiar visível.

Por fim, esse mecanismo desfez a última coincidência intrigante: por que dois bugs completamente sem relação caíam majoritariamente em `DocumentTree::updateDocument`. A race do `libunwind` concentrava-se ali porque `updateDocument` está sempre ativo quando o backpressure de ingestão lança exceção; já o bug silencioso de hardware de `%rsp` concentrava-se ali porque o servidor físico defeituoso pertencia a um SKU de ingestão em massa cuja CPU passa a maior parte do tempo dentro de `updateDocument`. A OpenAI mitigou imediatamente trocando GNU `libunwind` pelo unwinder do `libgcc` — ganhando de bônus menor contenção de locks em VMs grandes — e enviou upstream um reprodutor autocontido e a correção ao GNU `libunwind`, além de verificar que outros unwinders não tinham o mesmo defeito.

### Princípio e Regra

- **Falhas Raras em Frota Seguem Equações Multiplicativas de Exposição:** Quantifique races estreitas suspeitas com um modelo rápido de Fermi (`(janela / período_do_sinal) * taxa_de_eventos * hosts`) e inspecione mudanças aparentemente benignas que alterem qualquer fator multiplicativo (incluindo profundidade de pilha ou perfil de carga). *(Bugs latentes de décadas permanecem invisíveis enquanto qualquer fator do produto de ativação for zero ou pequeno, e explodem em incidentes diários no instante em que uma mudança rotineira empurra todos os fatores acima do limiar ao mesmo tempo.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A janela de race tem literalmente 1 instrução (~100 picossegundos / 10⁻¹⁰ s em CPUs superescalares out-of-order); a frota via >12 ('mais de uma dúzia') de crashes return-to-null por dia.
- Estimativa de Fermi: janela de 10⁻¹⁰ s / período de 10⁻² s do SIGUSR2 = ~10⁻⁸ de probabilidade por handler de limpeza/catch; backpressure de ingestão do Rockset lança ~10⁴ exceções/s por host sobrecarregado -> MTBF = 10⁴ s (~1 crash a cada poucas horas por host sobrecarregado).
- Bug do GNU libunwind tem >18 anos (desde o primeiro release x86_64 com unwind C++); tornou-se visível pelo produto taxa de exceções × taxa de SIGUSR2 × profundidade de pilha do signal handler após adicionar `timer_getoverrun` para sinais mesclados (zero crashes antes da mudança; baixo até a carga de backpressure crescer).
- Dupla coincidência em `DocumentTree::updateDocument`: crashes do libunwind aconteciam no ponto de disparo do backpressure, enquanto o nó físico ruim era de um SKU de ingestão em massa que gasta quase toda a CPU em `updateDocument`.
- Resolução: troca imediata para o unwinder do `libgcc` (bônus: menor contenção de locks importante em VMs grandes), envio upstream de reprodutor autocontido e correção ao GNU `libunwind`, verificação de que outros unwinders não têm o mesmo bug.

**O que inferimos para engenharia:**
- Usar exceções C++ para controle de fluxo de alta frequência (`~10⁴` exceções/s para backpressure normal de ingestão) traz riscos operacionais ocultos além do custo de CPU: exercita caminhos frios de runtime (unwinding DWARF, locks do unwinder, interações com sinais) em volume ordens de grandeza maior do que o testado pelas bibliotecas.
- Qualquer pequena adição dentro de um signal handler POSIX (mesmo uma única chamada auxiliar como `timer_getoverrun`) pode ampliar o stack frame gerado pelo compilador e mudar quais endereços obsoletos da pilha são sobrescritos — tornando crítica a disciplina de pilha em signal handlers.

*A calculadora Fermi de MTBF em frota e o harness de reprodução abaixo são criações originais transformando o cálculo de taxas e a estratégia de reprodução upstream da OpenAI em uma ferramenta reutilizável de verificação.*

### Exemplo Prático (Exemplo Criado para Ensino): Verificação de Fermi para Taxa de Race e Reprodutor de Estresse Sinal × Unwind

- **Cenário:** Você suspeita que uma janela de race de 1 instrução em uma biblioteca de runtime explica crashes diários em produção e precisa tanto de uma verificação quantitativa rápida quanto de um reprodutor isolado para validar o patch.
- **Implementação:** Calcule os crashes esperados por dia a partir da largura da janela, período do sinal e taxa de exceções; depois comprima o MTBF de horas para segundos em um reprodutor C++ isolado elevando a frequência de `SIGUSR2` (ex.: 10⁻⁴ s) e lançando exceções em loop apertado com frame profundo no signal handler.

```text
# 1. Fermi Fleet Sanity Check (exact Rockset order-of-magnitude math)
window_s     = 1e-10   # ~100 ps (1 instruction on superscalar CPU)
signal_dt_s  = 1e-2    # SIGUSR2 every ~10 ms CPU time
p_per_unwind = window_s / signal_dt_s        # 1e-8
throws_per_s = 1e4     # overloaded host ingest backpressure
mtbf_host_s  = 1.0 / (p_per_unwind * throws_per_s)  # 1e4 s (~2.78 hours)
# Across 2 overloaded hosts -> ~17 crashes/day (matches '>12 crashes/day' observed)

# 2. Accelerating the reproducer by 1000x (MTBF ~10s on 1 core):
#   - Set ITIMER_PROF / timer_create(CLOCK_THREAD_CPUTIME_ID) to 100 us (1e-4 s) -> 100x
#   - Tight throw/catch loop (~1e5 throws/s) -> 10x
#   - Add volatile char pad[512] in SIGUSR2 handler so frame reliably reaches stale ucontext_t
#   => Expected crash within ~10 seconds on unpatched GNU libunwind; 0 crashes after fix.
```

- **Resultado:** Confirma quantitativamente que uma race de 100 picossegundos explica o volume de crashes da frota e transforma uma falha de horas em produção em um teste de regressão determinístico de 10 segundos.

### Como Aplicar Passo a Passo

1. Antes de descartar qualquer race estreita de concorrência/sinal como 'rara demais', rode uma conta de Fermi de 4 linhas: `(janela_de_race / período_do_gatilho) * taxa_de_eventos * hosts_ativos`.
2. Identifique todos os termos multiplicativos da taxa de falha (frequência do evento, taxa de interrupção, sobreposição de memória/pilha) e revise commits ou mudanças de tráfego recentes que tiraram algum termo de perto de zero.
3. Evite usar exceções C++ para controle de fluxo esperado de alta frequência (como backpressure rotineiro de sobrecarga a 10⁴/s); prefira códigos explícitos de status/erro (`std::expected` / `StatusOr`) em caminhos quentes.
4. Ao corrigir um bug upstream de runtime, construa um reprodutor autocontido acelerado (elevando taxas de disparo em 100×–1000×), envie a correção upstream e audite bibliotecas irmãs/unwinders para o mesmo padrão.

- **Onde usar:** Avaliação de race conditions de baixa probabilidade em frotas de produção, design de mecanismos de backpressure/tratamento de erro em caminhos quentes e criação de reprodutores para correções upstream de runtime.
- **Quando evitar:** Não trate estimativas de Fermi como provas estatísticas exatas quando os parâmetros de taxa não foram medidos; sempre corrobore a ordem de grandeza com telemetria real ou um reprodutor acelerado.
- **Verificação:** Confirme que a taxa de crashes prevista por Fermi cai na mesma ordem de grandeza da frequência observada em produção, e valide que o reprodutor acelerado derruba binários sem patch consistentemente enquanto passa com zero crashes após a correção.

### Trade-Offs

- **Exceções C++ para backpressure de sobrecarga vs. propagação explícita de erros por valor de retorno?** Exceções simplificam abortar pilhas profundas de query/ingestão sem passar verificações de erro em todo lugar, mas lançar ~10⁴/s transforma a maquinaria fria de unwinding DWARF em caminho quente — expondo contenção de locks e races raras de sinais.
- **Troca imediata de biblioteca (`libgcc`) vs. aguardar patch e redeploy do GNU `libunwind`?** Trocar para `libgcc` mitigou os crashes em produção imediatamente e entregou menor contenção de locks em VMs grandes, permitindo à OpenAI enviar upstream um reprodutor autocontido e a correção ao GNU `libunwind` para todo o ecossistema.

### Erros Comuns e Anti-Padrões

- Descartar uma janela de race de 1 instrução por instinto sem multiplicar pelas taxas de eventos da frota e frequência de interrupções.
- Assumir que um bug não pode ter décadas apenas porque os crashes em produção só começaram após uma mudança aparentemente sem relação (como adicionar `timer_getoverrun` ou aumentar tráfego).

### Conexões no Cérebro

- **[confirms] philosophy-design** (define-errors-out-of-existence): Confirma o alerta de Ousterhout sobre proliferação de exceções: tratar backpressure rotineiro de sobrecarga como exceções C++ transforma operação normal em unwinding pesado de runtime.
- **[confirms] philosophy-design** (designing-for-performance): Reforça medir custos reais de caminho quente e contenção de locks: trocar para `libgcc` resolveu tanto a race de sinais quanto a contenção de locks em VMs multi-core durante unwinding.

---

## 5. Operacionalizando Confiabilidade: Instrumentação Profunda e Ferramentas Automatizadas de Investigação

- **Seção original:** The power of a population-level diagnosis
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/openai-core-dump-epidemiology#instrumentation-and-population-debugging

> **Em linguagem simples:** A virada decisiva não foi genialidade em assembly — foi construir um conjunto de dados de alta qualidade. Engenharia de confiabilidade significa investir continuamente em instrumentação e fluxos forenses automatizados para que os bugs 'impossíveis' de amanhã virem diagnósticos rotineiros.

### Teoria Completa e Raciocínio

Olhando em retrospecto para ligação dinâmica, metadados DWARF de unwind, entrega de sinais Linux, ABI System V AMD64 e maquinaria de exceções C++, Nathan Bronson destaca uma conclusão deliberadamente sóbria: nenhuma dessas especialidades de baixo nível foi o passo mais importante. O verdadeiro ponto de inflexão foi construir um conjunto de dados populacional completo e de alta qualidade. Sem dados limpos, engenheiros experientes gastaram dias tentando encaixar dois fenômenos sem relação em uma única narrativa e vencer evidências contraditórias no raciocínio puro. No instante em que a qualidade dos dados melhorou, a estrutura de ambos os bugs ficou óbvia e a depuração ficou simples.

Isso reformula como times de infraestrutura devem investir em confiabilidade. Tratar confiabilidade apenas como heroísmo reativo — corrigir bugs isolados depois que acontecem — deixa organizações vulneráveis sempre que múltiplos defeitos sutis coincidem em escala. Em vez disso, confiabilidade sustentável em serviços como o Rockset nasce de investimentos compostos em instrumentação profunda (capturar registradores brutos em handlers fatais, preservar frame pointers, rotular identidade de infraestrutura), pipelines automatizados de investigação (scripts auxiliados por LLMs que varrem um ano de artefatos de crash em paralelo) e fluxos/runbooks operacionais que codificam novas classes de falha como corrupção silenciosa de CPU.

De forma reveladora, LLMs exercem um papel preciso e de altíssima alavancagem nesse fluxo: no início, pedir ao ChatGPT para levantar hipóteses de causa raiz sobre sintomas contraditórios de caso único falhou exatamente como os especialistas humanos. Onde o ChatGPT gerou impacto massivo foi escrevendo o script de engenharia de dados que baixava prefixos de core dumps, extraía registradores, filtrava falsos positivos e classificava um ano inteiro de cores de produção em paralelo — transformando artefatos opacos em evidência epidemiológica limpa.

### Princípio e Regra

- **Dados Melhores Vencem Raciocínio Mais Brilhante:** Invista em telemetria de crash de alta fidelidade e pipelines automatizados de mineração de artefatos antes de depender de forense manual heroica — e use assistentes de IA para construir pipelines de limpeza de dados em vez de adivinhar causas raízes a partir de sintomas incompletos. *(Nenhum nível de raciocínio humano ou de LLM consegue deduzir uma causa única coerente a partir de um dataset misturado; dados populacionais limpos tornam bugs difíceis evidentes e multiplicam a capacidade do time em incidentes futuros.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O passo mais importante não foi leitura brilhante de assembly nem conhecimento profundo de DWARF/ABI/linkagem, mas construir um conjunto de dados populacional completo e de alta qualidade.
- Sem esse dataset, engenheiros misturavam dois fenômenos distintos em uma única história; quando os dados melhoraram, a depuração ficou mais fácil.
- Confiabilidade não é apenas corrigir bugs depois que ocorrem — é construir instrumentação profunda, investigações automatizadas, ferramental operacional, fluxos e habilidades que transformam problemas impossíveis em diagnosticáveis e solucionáveis.

**O que inferimos para engenharia:**
- Na depuração assistida por IA, o padrão de prompt de maior retorno quando travado em um incidente 'impossível' não é 'adivinhe o que causou este stack trace', mas 'escreva um script paralelo para extrair invariantes estruturados de todos os artefatos de crash e cruzá-los com metadados de host/release'.
- Todo postmortem de um incidente de vários dias deve deixar um ganho permanente de observabilidade (como dumps de registradores nos logs fatais) e um script reutilizável de consulta populacional para que a próxima recorrência leve minutos em vez de semanas.

*O checklist composto de confiabilidade pós-incidente abaixo é uma síntese original operacionalizando o princípio conclusivo de Nathan Bronson em entregáveis concretos de engenharia.*

### Exemplo Prático (Exemplo Criado para Ensino): Template Composto de Confiabilidade Pós-Incidente (Instrumentação + Ferramental)

- **Cenário:** Seu time acabou de resolver um crash complexo de produção que levou semanas envolvendo falha de infraestrutura e bug em biblioteca de terceiros, e quer garantir que o próximo incidente similar seja diagnosticado em menos de uma hora.
- **Implementação:** Exija quatro entregas concretas no postmortem além do patch do bug: (1) telemetria mais rica em log eliminando download manual de cores, (2) classificador paralelo de artefatos versionado, (3) política de atribuição de infraestrutura e (4) runbook + teste de regressão upstream.

```text
POSTMORTEM COMPOUNDING DELIVERABLES (BEYOND THE IMMEDIATE FIX):
[1] Log-Level Telemetry Upgrade : Fatal handler emits raw regs (%rip/%rsp/%rbp) + host/SKU/VM-age
[2] Checked-in Epidemiology CLI : `tools/crash-epidemiology --since 90d --group-by cluster,host,release`
[3] Attribution-Friendly Infra  : Prefer VM reuse over churn; expose physical-host/rack correlation IDs
[4] Runbook & Upstream Hygiene  : Document silent-hardware triage path + upstream minimal reproducer
```

- **Resultado:** Converte heroísmo pontual de depuração em capacidade institucional permanente que reduz o MTTR de incidentes futuros de semanas para minutos.

### Como Aplicar Passo a Passo

1. Defina um limite de tempo para investigações de caso único ('modo médico') em crashes recorrentes de frota; se contradições persistirem após 1 dia, exija construir um dataset populacional.
2. Use LLMs de código principalmente para construir scripts rápidos de extração e estratificação de artefatos em vez de levantar hipóteses sem fim sobre um único dump incompleto.
3. Converta toda extração forense manual que resolveu um incidente em telemetria estruturada permanente nos logs para que futuras detecções dispensem download manual de cores.
4. Preserve e versione seus scripts de classificação de crashes e dashboards de correlação por host como ferramental operacional de primeira classe.

- **Onde usar:** Times de infraestrutura que operam grandes frotas stateful ou intensivas em computação (bancos de dados, motores de busca, runtimes de inferência, nós de armazenamento) com SLOs contínuos de confiabilidade.
- **Quando evitar:** Superinvestir em infraestrutura pesada de mineração de crashes para protótipos pequenos de baixo tráfego antes mesmo de ter logs estruturados básicos e captura de crashes.
- **Verificação:** Verifique se qualquer engenheiro de plantão consegue classificar os últimos 30 dias de crashes de produção por assinatura de registradores, cluster, host e release com um único comando sem abrir o gdb manualmente.

### Trade-Offs

- **Entregar ferramental permanente de observabilidade vs. voltar imediatamente para a próxima feature após o patch?** Construir ferramental automatizado de análise de crashes e aprimorar handlers de sinal custa dias extras pós-incidente, mas se paga exponencialmente quando surge a próxima anomalia rara de hardware ou runtime.
- **Usar LLMs para gerar hipóteses vs. usar LLMs para construir pipelines de limpeza de dados?** LLMs travam exatamente como humanos quando recebem sintomas misturados de um caso único, enquanto usar um LLM para escrever rapidamente scripts paralelos de parsing de artefatos cria verdade-base limpa que torna o diagnóstico trivial.

### Erros Comuns e Anti-Padrões

- Encerrar uma saga de depuração de várias semanas com apenas um patch pontual ou entrada de denylist, deixando a telemetria fatal e o ferramental de investigação intactos.
- Glorificar depuração heroica em assembly de baixo nível acima de engenharia de dados sistemática e higiene de instrumentação.

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirma que excelência operacional e confiabilidade exigem medição automatizada e ferramentas de feedback, não heroísmo manual pontual.
- **[confirms] pragmatic-programmer** (the-basic-tools): Ecoa o princípio de PRAG de afiar e automatizar suas ferramentas de diagnóstico para que bugs difíceis permaneçam fáceis de detectar permanentemente.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected SVG: Corrupted-stack crashes) — Crashes de Pilha Corrompida e a Red Zone de 128 Bytes do AMD64

- **O que mostra:** Um layout vertical da pilha dividido em três zonas: frames vivos acima de `%RSP` (com `%RBP` apontando para `RETURN ADDRESS` e `SAVED FRAME PTR %RBP` do frame ativo, e `%RSP` destacado em laranja como valor corrompido), a red zone inativa de 128 bytes abaixo de `%RSP` preservando o `RETURN ADDRESS` corrompido em laranja e o `SAVED FRAME PTR %RBP` intacto de `FUNC X`, e frames inativos mais profundos (`Callee saved registers`, `Local variables...`) sobrescritos pelo handler `SIGSEGV` da folly.
- **Como ler:** Leia de cima para baixo, dos endereços mais altos (chamadores vivos) para os mais baixos (frames recém-desempilhados). Siga as setas à direita para cima acompanhando a lista encadeada de ponteiros `%RBP` salvos por `-fno-omit-frame-pointer`, e observe as duas linhas horizontais que separam frames vivos, a red zone de 128 bytes protegida pelo kernel e a região inferior sobrescrita quando o handler fatal da folly roda na pilha da thread.
- **Insight central:** Como a ABI System V AMD64 proíbe o kernel de tocar nos 128 bytes abaixo de `%rsp`, os cabeçalhos dos frames desempilhados sobrevivem ao handler de `SIGSEGV` — expondo slots de `RETURN ADDRESS` corrompidos (`NULL`) e valores deslocados de `%RSP` enquanto variáveis locais mais fundas são apagadas.

```text
High Addresses (Caller)                                   ^ Saved %RBP chain
  +---------------------------------------+               | (-fno-omit-frame-pointer)
  | [ Caller Frame ]                      |---------------+      
  +---------------------------------------+               |
%RBP -> | RETURN ADDRESS                  |               |  ^ Live stack frames
        | SAVED FRAME PTR %RBP            |<--------+     |
%RSP*-> | (corrupted %RSP in Bug #1)      |         |     |
  +---------------------------------------+         |     |
====================================================|=====|======================
        | [FUNC X] RETURN ADDRESS* (NULL) |         |     |  v Inactive frames
        | [FUNC X] SAVED FRAME PTR %RBP   |---------+     |    (128-byte Red zone:
        |                                 |               |     preserved by ABI)
==========================================================|======================
        | Callee saved registers          |<--+           |  v Inactive frames
        | Local variables...              |   |           |    (Clobbered by folly
  +---------------------------------------+   |           |     SIGSEGV handler)
  | [ Older popped frame ... ]            |---+           |
Low Addresses (* = corrupted values highlighted in orange)
```

### Figure 2 (Inspected SVG: Crash rate by cluster) — Estratificação Populacional: Taxa de Crash por Cluster do Rockset em ~70 Dias

- **O que mostra:** Barras verticais de taxa diária de crashes nos clusters Rockset #1 a #7 ao longo de ~70 dias (eixo X `Days` 0–70, eixo Y `Rockset cluster #` 1–7), coloridas pelo rótulo automático do prefixo de core: `RETURN-TO-NULL` (laranja claro) vs. `MISALIGNED-STACK` (marrom escuro).
- **Como ler:** Percorra horizontalmente cada linha de cluster do Dia 0 ao Dia 70. Note que `RETURN-TO-NULL` (laranja claro) aparece continuamente nos clusters 2, 3 e 6 (além de intermitentemente no 4 e mais tarde no 7 e 1, com o 5 vazio), enquanto `MISALIGNED-STACK` (marrom escuro, picos mais altos) surge estritamente no cluster 1 com início nítido por volta do Dia 55 até ~Dia 67.
- **Insight central:** Visualizar a população limpa prova de imediato duas causas raízes independentes: uma race de software em toda a frota (`return-to-null`) e uma falha de hardware localizada em um único cluster/host com data de início clara (`misaligned-stack`).

```text
Rockset Cluster #  (o = RETURN-TO-NULL [libunwind] | # = MISALIGNED-STACK [bad host])
 7 |                                         o o         o o o o o o o o o o o
 6 |     o o  o o   o o o o    o o o o o o o o o o o   o o o o o o o o o   o o o o
 5 |                                (no crashes)
 4 |       o o o     o o  o o o o   o o o o o o o     o o o   o o o     o o o o o o
 3 | o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o
 2 | o o o   o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o
 1 |                   o o                     o o   o o o o o # # # # # # # # o o
   +---------+---------+---------+---------+---------+---------+---------+
   0        10        20        30        40        50        60        70  Days
                                                            ^ Day ~55: single bad
                                                              Azure host onset (Cluster 1 ONLY)
```

## Comparação das Duas Populações de Crash Misturadas no Rockset

| Dimensão | Bug #1: Corrupção Silenciosa de Hardware | Bug #2: Race de 18 Anos no GNU libunwind |
| --- | --- | --- |
| Sintoma de Registrador / Pilha | `%rsp` desalinhado em 8 bytes no meio da função; crash no retorno mesmo em código simples sem exceções | Slot de `RETURN ADDRESS` contém `NULL` no `retq` durante unwinding de exceções C++ |
| Assinatura Populacional | 1 região / apenas Cluster 1, início abrupto (~Dia 55–67), nunca em nós longevos, rastreado a 1 host físico Azure | Espalhado por vários clusters (2, 3, 6, 4, 7, 1) e regiões; alta gradual; >12 crashes/dia na frota |
| Por Que Atingia `DocumentTree::updateDocument` | O servidor físico defeituoso era de um SKU de ingestão em massa que gasta quase toda a CPU em `updateDocument` | `updateDocument` está sempre ativo quando o backpressure de ingestão lança ~10⁴ exceções C++/s |
| Mecanismo e Reprodutibilidade | Corrupção silenciosa de aritmética/registradores da CPU; não reproduzido mesmo após semanas de stress test no host | Race de 1 instrução (~100 ps) em `_Ux86_64_setcontext` + `SIGUSR2` + crescimento de pilha por `timer_getoverrun`; reproduzível isoladamente |
| Mitigação e Correção Sistêmica | Host colocado em denylist; dump de registradores nos logs do handler da folly, reutilização de VMs e novos runbooks | Troca para unwinder do `libgcc` (menor contenção de locks em VMs grandes); reprodutor e fix enviados upstream ao GNU `libunwind` |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] pragmatic-programmer#the-basic-tools** (2026-06-30): Atualiza a disciplina clássica de depuração de caso único de O Programador Pragmático para frotas em nuvem de 2026: quando crashes individuais geram contraexemplos conflitantes, a classificação populacional automatizada sobre prefixos de core dumps precisa preceder a forense profunda para separar bugs misturados de hardware e software.
- **[CONFIRMS] pragmatic-programmer#concurrency** (2026-06-30): Confirma os alertas de concorrência de PRAG na fronteira de assembly/ABI: sinais POSIX assíncronos (`SIGUSR2`) atuam como concorrência oculta na mesma thread, transformando uma leitura pós-`%rsp` de 1 instrução (~100 ps) no GNU libunwind em >12 crashes diários na frota quando exceções de backpressure chegam a 10⁴/s.
- **[CONFIRMS] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-06-30): Confirma a tese de governança de FSA2 com um caso concreto de confiabilidade em 2026: resiliência duradoura exigiu adicionar dumps de registradores aos handlers fatais, mudar o control plane de reciclagem para reutilização de VMs para atribuir hosts ruins e institucionalizar pipelines automatizados de epidemiologia de crashes.
- **[UPDATES] legacy-code#understanding-unfamiliar-code** (2026-06-30): Estende os métodos de Feathers para raciocinar sobre código de runtime legado/de terceiros: nunca confie em premissas teóricas de versionamento de símbolos quando binários linkam runtimes sobrepostos (`libgcc` + GNU `libunwind`) — inspecione binários em execução e audite o assembly upstream quando invariantes de pilha falham.
