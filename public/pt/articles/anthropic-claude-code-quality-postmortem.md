# ART-10 · Uma atualização sobre os relatos recentes de qualidade no Claude Code

> Como três mudanças separadas no harness — esforço padrão de raciocínio, um bug persistente no cache de thinking após ociosidade e um prompt de concisão de 25/100 palavras — pareceram degradação do modelo com a API intacta.

- **Autor / Organização:** Anthropic Engineering · Anthropic
- **Publicado em:** 2026-04-23
- **Trilha:** Engenharia de Software Nativa de IA
- **Fonte Original:** https://www.anthropic.com/research/april-23-postmortem
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-claude-code-quality-postmortem
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 13/16 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Diagnostica por que usuários do Claude Code, Claude Agent SDK e Claude Cowork enfrentaram quedas amplas e inconsistentes de qualidade e consumo acelerado de limites entre março e abril de 2026 mesmo com a API e a camada de inferência da Anthropic totalmente intactas — e estabelece controles de release para evitar regressões no harness.
- **Público-alvo:** Engenheiros de produto de IA, desenvolvedores de harnesses para agentes de código, líderes de avaliação de LLMs, engenheiros de confiabilidade de plataforma e líderes técnicos que operam cache de prompt ou controle de orçamento de raciocínio em produção.
- **Argumento central:** Em produtos agênticos de IA, a percepção de 'degradação do modelo' frequentemente nasce no harness do produto — orçamento padrão de raciocínio, gestão com estado de contexto/cache e instruções de system prompt sem ablação — e não nos pesos do modelo. Como rollouts escalonados, builds internos divergentes no dogfooding, suítes estreitas de evals e costuras entre repositórios escondem esses bugs dos testes padrão, harnesses exigem o mesmo rigor de infraestrutura distribuída: dogfooding do build público, gating por modelo, ablações de prompt por modelo, revisão de código multi-repositório, períodos de soak e rollouts graduais.
- **Progressão:** O postmortem parte do escopo geral e da linha do tempo (confirmando que a API e a camada de inferência permaneceram intactas nos três incidentes de março–abril), avança pelas análises detalhadas de causa raiz de cada regressão (inércia do esforço padrão, bug persistente de limpeza de thinking gerando amnésia + cache misses e prompt de concisão não isolado causando queda de 3%) e encerra com sete salvaguardas concretas de processo e ferramental para futuros releases.

### Como Explicar para Humanos

Imagine motoristas reclamando durante um mês que o motor do carro perdeu potência, quando o motor em si nunca mudou. Na prática, três ajustes separados na oficina se sobrepuseram: um baixou a marcha padrão para economizar tempo e quase ninguém trocou de volta; o segundo tentou limpar rotas antigas após 1 hora parado, mas acabou apagando a memória do trajeto a cada semáforo e piorando o consumo; e o terceiro mandou o copiloto falar em frases de no máximo 25 palavras, reduzindo a qualidade em 3% em todos os modelos.

### Como Operacionalizar em LLMs

Aplique este postmortem como checklist operacional de defesa sempre que alterar um harness de agente: (1) separe imediatamente regressões de modelo vs. harness; (2) trate padrões de inteligência como altamente pegajosos — adote inteligência alta/xhigh por padrão em vez de esperar que usuários subam manualmente; (3) imponha invariantes de imutabilidade de prefixo em otimizações de prompt caching e poda de contexto, testando retomadas após >1h ocioso e interrupções no meio de tool calls; (4) restrinja regras de prompt específicas de modelo exatamente ao modelo-alvo e rode ablações linha a linha em evals amplas por modelo; (5) faça dogfooding no build público exato e forneça contexto multi-repositório ao code review automatizado.

## Princípios Centrais

- **Regressões Escalonadas no Harness Simulam Degradação do Modelo:** Quando mudanças independentes na camada de produto atingem fatias sobrepostas de tráfego em datas diferentes, usuários percebem queda difusa e inconsistente de inteligência mesmo com pesos e API intactos.
- **Padrões Dominam a UX: Adote Inteligência Alta por Padrão:** Mesmo avisos na inicialização, seletores inline e palavras-chave avançadas não tiram a maioria dos usuários de um padrão reduzido; em agentes de código críticos, adote esforço alto por padrão e deixe o usuário reduzir em tarefas simples.
- **Preserve a Imutabilidade do Prefixo Histórico no Prompt Caching:** Qualquer otimização de poda de contexto que dispare por engano a cada turno em vez de uma única vez muta retroativamente o prefixo do prompt — causando simultaneamente amnésia no agente e cache misses contínuos que aceleram o gasto de cota.
- **Isole por Modelo e Faça Ablação Linha a Linha em Todo System Prompt:** Instruções curtas e aparentemente inofensivas no prompt (como limites de palavras) podem interagir com outras regras e derrubar de forma mensurável a inteligência de código em vários modelos se não forem restritas ao modelo-alvo e validadas com ablações amplas por modelo.
- **Faça Dogfooding do Build Público Exato e Revise Entre Repositórios:** Feature flags internas e branches experimentais de UI mascaram silenciosamente bugs exclusivos da versão pública, enquanto falhas na costura entre harness cliente, headers de API e extended thinking escapam de revisões em repositório único sem contexto multi-repositório.

---

## 1. Como Três Regressões Escalonadas no Harness Pareceram Degradação do Modelo

- **Seção original:** An update on recent Claude Code quality reports (Overview)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-claude-code-quality-postmortem#overlapping-harness-degradation

> **Em linguagem simples:** Entre março e abril de 2026, usuários relataram piora sensível no Claude — mas a API e a camada de inferência nunca mudaram. Três regressões independentes na camada de produto atingiram fatias sobrepostas de tráfego no Claude Code, Claude Agent SDK e Claude Cowork em datas escalonadas, criando a ilusão de queda ampla e errática do modelo.

### Teoria Completa e Raciocínio

Em 23 de abril de 2026, a engenharia da Anthropic publicou um postmortem direto respondendo a um mês de relatos de queda na qualidade das respostas do Claude. A primeira fronteira diagnóstica foi arquitetural: a empresa confirmou de imediato que nem a API nem a camada de inferência foram afetadas e reforçou que nunca degrada modelos intencionalmente. Todas as regressões confirmadas ocorreram exclusivamente na camada de produto agêntico — especificamente no **Claude Code**, no **Claude Agent SDK** e no **Claude Cowork**.

A investigação isolou três mudanças totalmente distintas lançadas ao longo de seis semanas, todas resolvidas até **20 de abril (v2.1.116)**: (1) em **4 de março**, a troca do esforço padrão de raciocínio do Claude Code de `high` para `medium` (revertida em **7 de abril**; afetou **Sonnet 4.6** e **Opus 4.6**); (2) em **26 de março**, um bug numa otimização de sessões ociosas que passou a apagar blocos anteriores de thinking a cada turno (corrigido em **10 de abril**, **v2.1.101**; afetou **Sonnet 4.6** e **Opus 4.6**); e (3) em **16 de abril**, uma instrução de concisão no system prompt que, combinada a outras edições de prompt, prejudicou a qualidade de código (revertida em **20 de abril**; afetou **Sonnet 4.6**, **Opus 4.6** e **Opus 4.7**).

A cronologia explica por que o diagnóstico demorou tanto. Como cada alteração atingiu uma fatia diferente do tráfego (usuários no padrão de esforço, sessões retomadas após >1h de ociosidade e tráfego multi-modelo após 16 de abril) em datas diferentes, o efeito agregado pareceu uma degradação difusa e inconsistente em vez de uma regressão única. Embora a investigação tenha começado no **início de março**, os primeiros relatos eram difíceis de separar da variação normal de feedback, e nem o uso interno nem as evals existentes reproduziram os problemas inicialmente. Como compensação pela experiência abaixo do esperado, a Anthropic resetou os limites de uso de todos os assinantes em **23 de abril**.

### Princípio e Regra

- **Separe Primeiro Camada de Modelo vs. Camada de Harness:** Quando usuários relatarem quedas difusas e inconsistentes de qualidade em IA, audite toda mudança do harness de produto (padrões, poda de contexto, system prompts, flags do SDK) em uma linha do tempo unificada antes de assumir deriva do modelo ou da inferência. *(Um produto de código com IA é uma pilha completa (modelo + inferência + API + gerenciador de contexto + prompt + padrões de UI); edições sobrepostas no harness produzem sintomas ruidosos indistinguíveis de degradação estocástica do modelo sob a ótica do usuário.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Produtos afetados: Claude Code, Claude Agent SDK e Claude Cowork; API e camada de inferência confirmadas imediatamente como intactas, e a Anthropic afirma nunca degradar modelos intencionalmente.
- Todos os três problemas resolvidos em 20 de abril (v2.1.116): (1) 4 mar esforço padrão `high` -> `medium` (revertido 7 abr; Sonnet 4.6 e Opus 4.6); (2) 26 mar bug de limpeza de thinking após >1h ocioso disparando a cada turno (corrigido 10 abr, v2.1.101; Sonnet 4.6 e Opus 4.6); (3) 16 abr system prompt de concisão prejudicando qualidade de código combinado a outras mudanças de prompt (revertido 20 abr; Sonnet 4.6, Opus 4.6 e Opus 4.7).
- Fatias de tráfego e cronogramas escalonados fizeram o impacto agregado parecer degradação ampla e inconsistente; a investigação iniciada no começo de março teve dificuldade para separar o sinal do ruído normal de feedback, e nem uso interno nem evals reproduziram inicialmente.
- Em 23 de abril, a Anthropic resetou os limites de uso para todos os assinantes.

**O que inferimos para engenharia:**
- A triagem de incidentes de qualidade em produtos agênticos precisa de um 'log unificado de mudanças do harness' correlacionando versões de cliente, parâmetros padrão, flags server-side e hashes de prompt com coortes de feedback (retomada após ociosidade vs. sessão nova, esforço padrão vs. customizado, ID do modelo).
- Como o feedback varia naturalmente com a dificuldade das tarefas, médias globais de satisfação escondem regressões severas em coortes específicas (como sessões ociosas >1h) até que telemetria segmentada ou traces reprodutíveis via `/feedback` tragam o padrão à tona.

*O runbook de triagem segmentada por coorte abaixo é uma criação original operacionalizando a linha do tempo dos três incidentes e a fronteira diagnóstica da Anthropic.*

### Exemplo Prático (Exemplo Criado para Ensino): Matriz de Triagem de Incidentes de Qualidade Agêntica (API vs. Coortes do Harness)

- **Cenário:** Canais de suporte e redes sociais relatam reclamações erráticas de que 'o modelo ficou mais burro e esquece o que estava fazendo' ao longo de duas semanas, enquanto benchmarks diretos da API seguem estáveis.
- **Implementação:** Divida a triagem em duas frentes paralelas: primeiro verifique determinismo/evals diretos da API, depois fatie a telemetria do harness por versão do cliente, parâmetro efetivo de esforço, faixa de ociosidade da sessão e hash exato do system prompt.

```text
QUALITY DEGRADATION TRIAGE (RUN IN ORDER):
1. Layer Isolation : Replay 50 failing user traces directly against raw Messages API
   -> Raw API passes, Harness fails => Confirmed Harness/SDK Regression
2. Change Timeline : Diff last 30 days of {default_params, context_pruning_flags, prompt_sha}
3. Cohort Slicing  : Group /feedback reports + cache-hit rate + token burn by:
   - effective_effort (default vs user-overridden)
   - session_idle_age (<15m vs >60m resumed sessions)
   - model_id x system_prompt_sha (catch un-gated prompt leakage)
4. Containment     : Revert suspect harness change immediately; issue user make-good if quota burned.
```

- **Resultado:** Isola regressões sobrepostas e específicas por coorte no harness em horas em vez de perseguir deriva fantasma de inferência por semanas.

### Como Aplicar Passo a Passo

1. Mantenha um registro imutável marcando cada sessão do agente com `{client_version, model_id, effective_effort, prompt_sha, active_experiments}`.
2. Diante de relatos de piora, execute imediatamente um replay diferencial API pura vs. harness completo para isolar camada de inferência vs. produto.
3. Segmente feedback de usuários e métricas de tokens/cache por estado do ciclo de vida da sessão (nova vs. retomada após >1h ociosa) e coorte de configuração (padrão vs. customizada).
4. Correlacione reclamações com rollouts sobrepostos do harness em uma janela móvel de 30 dias para que duas regressões escalonadas não pareçam um problema único e ruidoso de modelo.

- **Onde usar:** Qualquer produto de IA em produção que combine API de modelo de fundação com orquestração cliente/SDK, templates de prompt, headers de cache e orçamentos configuráveis de raciocínio.
- **Quando evitar:** Wrappers stateless de turno único sobre API sem gestão de system prompt, sem padrões de esforço e sem manipulação de histórico ou cache no cliente.
- **Verificação:** Confirme que, a partir de qualquer ID de sessão enviado via `/feedback`, um engenheiro consegue reconstruir o hash exato do prompt efetivo, o parâmetro de esforço, as flags de experimento ativas e os headers de API enviados em cada turno.

### Trade-Offs

- **Lançar várias otimizações no harness em semanas sobrepostas vs. serializar mudanças arriscadas com janelas de soak?** Rollouts sobrepostos maximizam velocidade no curto prazo, mas destroem a atribuição causal quando a qualidade cai — transformando três bugs isolados em uma crise de percepção de 'degradação do modelo' que dura um mês.
- **Esperar reprodução em evals internas vs. escalar diante de relatos reprodutíveis agrupados de usuários?** Esperar evals internas evita falsos alarmes vindos de queixas subjetivas, mas falha por completo quando o bug mora fora da superfície avaliada (como sessões CLI ociosas >1h ou padrões de UX).

### Erros Comuns e Anti-Padrões

- Descartar relatos de queda de qualidade só porque benchmarks da API pura e telemetria de inferência estão verdes — ignorando a camada espessa do harness entre o modelo e o usuário.
- Tratar edições de prompt no SDK/CLI, flags de cache e parâmetros padrão como ajustes triviais de produto isentos de linha do tempo unificada de releases e correlação de incidentes.

### Conexões no Cérebro

- **[confirms] ai-engineering** (ai-architecture-user-feedback): Confirma o Cap. 10 de AIE: loops de feedback de usuários e observabilidade ponta a ponta no harness da aplicação — e não apenas a saúde do endpoint do modelo — são indispensáveis para detectar degradação real.
- **[confirms] pragmatic-programmer** (the-basic-tools): Ecoa a disciplina de depuração 'não assuma, prove' de PRAG: isolar a API intacta da pilha mutada do harness é uma busca binária clássica entre camadas do sistema.

---

## 2. Tradeoffs de Computação em Tempo de Teste e a Lei de Ferro da Inércia dos Padrões

- **Seção original:** A change to Claude Code's default reasoning effort
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-claude-code-quality-postmortem#effort-default-stickiness

> **Em linguagem simples:** Reduzir o esforço padrão de raciocínio do Claude Code de `high` para `medium` eliminou pausas ocasionais que faziam a interface parecer travada em testes internos, mas saiu pela culatra em produção: a maioria dos usuários nunca mudou o padrão mesmo após avisos visíveis na UI, ficando com respostas visivelmente menos inteligentes até a Anthropic reverter para `xhigh`/`high`.

### Teoria Completa e Raciocínio

Quando a Anthropic lançou o **Opus 4.6** no Claude Code em **fevereiro**, o produto adotava esforço de raciocínio padrão `high`. O feedback inicial expôs um modo de falha incômodo de latência de cauda: no modo `high`, o Opus 4.6 às vezes pensava por tanto tempo que a UI parecia congelada, gerando latência e consumo de tokens desproporcionais. Por trás disso está a curva de computação em tempo de teste: em geral, quanto mais tempo o modelo pensa, melhor a saída, e os níveis de esforço expõem esse tradeoff entre inteligência, latência e limites de uso. A Anthropic calibra pontos discretos nessa curva (`low`, `medium`, `high`, `max` no Opus 4.6; acrescentando `xhigh` no Opus 4.7), define um padrão na camada de produto enviado à **Messages API** pelo parâmetro `effort` e expõe os demais níveis via `/effort`.

A inspeção do gráfico interno de avaliação autônoma de código da Anthropic (`Agentic coding performance by effort level`) torna o tradeoff concreto: o **Opus 4.7** domina o **Opus 4.6** em qualquer orçamento de tokens, e ambas as curvas sobem de forma monotônica com retornos decrescentes — no Opus 4.7, avançar de `low` (~33k tokens, ~51%) passando por `medium` (~44k, ~57%) e `high` (~73k, ~65%) até `xhigh` (~106k, ~71%) traz ganhos consistentes, enquanto saltar de `xhigh` para `max` (~210k tokens, ~75%) praticamente dobra o gasto de tokens por um ganho marginal bem menor. No Opus 4.6, as evals internas indicaram que `medium` (~52k tokens, ~48–49%) entregava inteligência apenas um pouco menor que `high` (~82k tokens, ~54–55%) com latência bem menor, sem caudas longas e esticando os limites de uso. Em **4 de março**, a Anthropic mudou o padrão do Claude Code de `high` para `medium` (afetando **Sonnet 4.6** e **Opus 4.6**) e explicou o motivo em um diálogo no produto.

A lição de produto foi categórica: **padrões vencem interfaces de descoberta**. Logo após 4 de março, usuários começaram a relatar que o Claude Code parecia menos inteligente. A Anthropic iterou bastante na visibilidade — lançou avisos na inicialização, um seletor inline de esforço e trouxe de volta o `ultrathink` —, mas **a maioria dos usuários continuou no padrão `medium`**. Desenvolvedores deixaram claro que preferem começar por padrão com inteligência mais alta e optar manualmente por esforço menor em tarefas simples, em vez de perder capacidade silenciosamente em problemas difíceis. Em **7 de abril**, a Anthropic reverteu a decisão: todos os usuários passaram a usar por padrão **`xhigh`** no **Opus 4.7** e **`high`** em todos os demais modelos.

### Princípio e Regra

- **Corrija Latência de Cauda Sem Rebaixar a Inteligência Base:** Defina o esforço padrão de raciocínio no joelho de alta capacidade da curva de computação em tempo de teste (ex.: `xhigh`/`high`) e resolva travamentos percebidos na UI com feedback visual em streaming e controles de redução opcional, nunca rebaixando o padrão global. *(Usuários raramente alteram configurações padrão mesmo após vários avisos, e atribuem a queda de capacidade à piora do modelo em vez de conferir um controle de esforço não ajustado.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O Opus 4.6 foi lançado no Claude Code em fevereiro com esforço padrão `high`, causando ocasionalmente tempos longos de pensamento em que a UI parecia congelada com latência e consumo de tokens desproporcionais.
- Os níveis de esforço escolhem pontos na curva de computação em tempo de teste enviados à Messages API como o parâmetro `effort`, com demais opções via `/effort`.
- O gráfico interno de avaliação autônoma de código plota Score (%) vs Total tokens (0–200k+) para Opus 4.6 (`low`, `medium`, `high`, `max`) e Opus 4.7 (`low`, `medium`, `high`, `xhigh`, `max`).
- Em 4 de março, o padrão mudou de `high` para `medium` (afetando Sonnet 4.6 e Opus 4.6) com diálogo explicativo no produto; apesar de avisos na inicialização, seletor inline de esforço e retorno do `ultrathink`, a maioria manteve o padrão `medium`.
- Revertido em 7 de abril: todos os usuários agora usam por padrão `xhigh` no Opus 4.7 e `high` em todos os outros modelos.

**O que inferimos para engenharia:**
- Como médias de eval ('inteligência levemente menor na maioria das tarefas') suavizam quedas abruptas em problemas difíceis, reduzir o esforço padrão penaliza desproporcionalmente os 10–20% de tarefas mais complexas — exatamente as sessões que usuários lembram e criticam.
- Separar o 'joelho da curva' (`xhigh` no Opus 4.7) da cauda extrema (`max`, ~2× tokens para pequeno ganho marginal) oferece uma heurística sólida para escolher padrões específicos por modelo.

*A política de esforço padrão calibrada por modelo abaixo é uma criação original codificando a regra de decisão de 7 de abril da Anthropic e a mitigação de latência de cauda.*

### Exemplo Prático (Exemplo Criado para Ensino): Política de Esforço Calibrada por Modelo com UX Sem Degradação na Cauda

- **Cenário:** Sua CLI de agente de código oferece dois modelos de fronteira com curvas distintas de computação em tempo de teste e recebe relatos ocasionais de pausas de 90 segundos que parecem travamento.
- **Implementação:** Fixe o esforço padrão de cada modelo no joelho de alta inteligência da sua curva (`xhigh` para Opus 4.7, `high` para Opus 4.6/Sonnet 4.6), transmita heartbeats de atividade de pensamento + cronômetro em tempo real para eliminar a sensação de congelamento e ofereça redução explícita em um comando (`/effort medium`) para edições triviais.

```text
const EFFORT_DEFAULTS = {
  'claude-opus-4-7': 'xhigh',   // Knee of curve (~106k tok vs ~210k at max)
  'claude-opus-4-6': 'high',    // Avoids medium intelligence drop
  'claude-sonnet-4-6': 'high',
};
// Never lower default effort globally to hide UI freezes.
// Instead: render live thinking status + elapsed seconds + easy cancel/opt-down:
//   "Thinking (xhigh, 18s)... press Ctrl+C or run `/effort medium` for quick edits"
```

- **Resultado:** Preserva inteligência de ponta para usuários que não mudam o padrão, elimina a confusão de 'UI congelada' e mantém `max` como escolha explícita para orçamentos extremos de tokens.

### Como Aplicar Passo a Passo

1. Plote Score (%) vs. Total de Tokens em todos os níveis de esforço separadamente para cada família de modelo antes de escolher o padrão do produto.
2. Escolha o padrão no joelho de alta inteligência (onde o ganho marginal por token ainda é forte), nunca abaixo dele em fluxos principais de engenharia.
3. Resolva a UX de latência de cauda diretamente (indicador vivo de raciocínio, cronômetro, cancelamento rápido) em vez de rebaixar o esforço para todos.
4. Meça qual percentual dos usuários ativos realmente altera os padrões — assuma inércia >80% ao estimar o raio de impacto de qualquer mudança de default.

- **Onde usar:** Agentes de código, assistentes de pesquisa profunda e produtos de raciocínio complexo que expõem controles de esforço em tempo de teste ou orçamento de thinking.
- **Quando evitar:** Autocomplete de latência ultrabaixa (tab-complete abaixo de 200ms) ou endpoints baratos de classificação/roteamento onde velocidade domina estritamente o raciocínio profundo.
- **Verificação:** Verifique se as coortes de tarefas difíceis (quartil superior de complexidade) têm zero regressão sob o esforço padrão escolhido e se turnos longos de raciocínio exibem progresso visível na UI em até 2 segundos.

### Trade-Offs

- **Padrão em `high`/`xhigh` (reduzir em tarefas simples) vs. padrão em `medium` (subir em tarefas difíceis)?** Adotar padrão alto consome mais tokens e adiciona latência em prompts triviais, mas protege a confiança em tarefas complexas de código onde o usuário não consegue saber se uma resposta fraca veio de modelo pior ou de esforço reduzido.
- **Definir o padrão do Opus 4.7 em `xhigh` vs. `max`?** A curva da Anthropic mostra que `xhigh` captura quase toda a performance de código do Opus 4.7 com cerca de metade dos tokens de `max`, evitando latência extrema e consumo excessivo de cota sem abrir mão de alta inteligência.

### Erros Comuns e Anti-Padrões

- Assumir que um aviso na inicialização, diálogo no produto ou botão inline fará a maioria dos usuários desfazer um rebaixamento indesejado do padrão.
- Usar notas médias de benchmark em tarefas majoritariamente fáceis para justificar redução de esforço sem checar a queda nas tarefas difíceis.

### Conexões no Cérebro

- **[updates] ai-engineering** (inference-optimization): Atualiza o Cap. 9 de AIE com curvas empíricas de 2026 de computação em tempo de teste mostrando que otimizar latência via rebaixamento do esforço padrão falha na UX por causa da inércia dos padrões.
- **[confirms] philosophy-design** (pull-complexity-downwards): Confirma o princípio de Ousterhout: obrigar usuários a microgerenciar `/effort` ou `ultrathink` empurra a complexidade de calibração do produto para o usuário em vez de escolher o padrão correto.

---

## 3. O Bug Persistente de Thinking Após Ociosidade: Amnésia de Raciocínio, Dreno por Cache Miss e Pontos Cegos Multi-Repositório

- **Seção original:** A caching optimization that dropped prior reasoning
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-claude-code-quality-postmortem#sticky-idle-thinking-cache-bug

> **Em linguagem simples:** Uma otimização pensada para limpar blocos antigos de thinking uma única vez ao retomar uma sessão ociosa há mais de uma hora acabou disparando em todos os turnos seguintes — causando ao mesmo tempo amnésia turno a turno no Claude e quebra do prompt caching a cada requisição, drenando limites de uso mais rápido enquanto escapou de testes e dogfooding interno por mais de uma semana.

### Teoria Completa e Raciocínio

Em sessões normais do Claude Code, os blocos anteriores de extended thinking permanecem no histórico da conversa para que, a cada novo turno, o Claude veja *por que* fez edições e chamadas de ferramenta anteriores. Em paralelo, o prompt caching guarda prefixos de tokens de entrada entre requisições seguidas à API e os despeja após um período de inatividade. Em **26 de março**, a Anthropic lançou uma otimização de eficiência afetando **Sonnet 4.6** e **Opus 4.6**: se uma sessão ficasse ociosa por **mais de uma hora**, a retomada já daria cache miss de qualquer forma, então o Claude Code podia limpar blocos antigos de thinking *uma única vez* para podar mensagens desnecessárias, reduzir tokens de entrada não cacheados e diminuir tanto a **latência na retomada** quanto o **custo do usuário ao retomar a sessão** — usando o **header de API `clear_thinking_20251015`** com **`keep:1`** — e voltar a enviar o histórico completo de raciocínio nos turnos seguintes.

Um bug de gestão de estado transformou essa poda única em uma flag persistente por turno. Depois que a sessão cruzava o limiar de >1h ociosa, todas as requisições seguintes daquele processo continuavam instruindo a API a manter apenas o bloco de raciocínio mais recente e descartar tudo antes dele. Como ilustra o diagrama `Resume after idle: intended vs actual` da Anthropic, o Turno 4 (retomada) era idêntico nos dois caminhos, mas no **Turno 5** o bug descartou retroativamente o thinking do Turno 4, e no **Turno 6** descartou tanto o do Turno 4 quanto o do Turno 5. Pior ainda, o defeito se agravava na interação: se o usuário enviasse uma mensagem de acompanhamento enquanto o Claude estava no meio de uma tool call, isso iniciava um novo turno sob a flag quebrada — descartando **até o raciocínio do turno atual**. O Claude continuava executando sem lembrar por que havia tomado as decisões anteriores, gerando esquecimento, repetição e escolhas estranhas de ferramentas. Ao mesmo tempo, apagar blocos anteriores mutava o prefixo histórico do prompt a *cada* turno, provocando **cache misses contínuos** e explicando os relatos paralelos de **limites de uso drenando mais rápido que o esperado**.

Igualmente revelador é *por que* o bug sobreviveu tanto tempo até ser corrigido em **10 de abril na v2.1.101**. Ele morava em uma costura tripla — a interseção entre **gestão de contexto do Claude Code**, **API da Anthropic** e **extended thinking** — e só disparava em um caso de borda (sessões ociosas >1h). Ele passou por múltiplas revisões humanas e automatizadas, testes unitários, testes E2E, verificação automatizada e dogfooding. A reprodução foi duplamente mascarada por dois experimentos não relacionados: (1) um **experimento server-side exclusivo interno de enfileiramento de mensagens**, e (2) uma **mudança ortogonal na forma de exibir thinking** que suprimiu o bug na maioria das sessões de CLI, escondendo-o mesmo quando o time testava builds externos. Por isso, levou **mais de uma semana** para descobrir e confirmar a causa raiz. Quando a Anthropic testou retroativamente sua ferramenta de **Code Review** nos PRs culpados, o **Opus 4.7 encontrou o bug ao receber os repositórios adicionais necessários para contexto completo**, enquanto o **Opus 4.6 não encontrou** — levando a empresa a adicionar suporte a múltiplos repositórios no Code Review.

### Princípio e Regra

- **Trate a Estabilidade do Prefixo de Cache como Invariante de Estado:** Qualquer header ou flag de poda única de contexto (como `keep:1` ao retomar após ociosidade) precisa ser limpo explicitamente após uma única transição e verificado em sequências multi-turno pós-ociosidade, interrupções no meio de tool calls e asserções de cache hit. *(O prompt caching depende de imutabilidade append-only do prefixo; uma flag de poda que gruda ligada quebra silenciosamente tanto a continuidade do modelo (amnésia) quanto a economia de cota/custo (cada turno vira um cache miss completo).)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A otimização de 26 de março buscava limpar blocos antigos de thinking uma única vez ao retomar sessões ociosas >1 hora (já despejadas do cache de prompt) para podar mensagens desnecessárias, reduzir tokens de entrada não cacheados e diminuir latência e custo de retomada via header `clear_thinking_20251015` com `keep:1`, voltando ao histórico completo depois; afetou Sonnet 4.6 e Opus 4.6.
- O bug manteve a limpeza em todos os turnos após cruzar o limiar de ociosidade uma vez; enviar mensagem de acompanhamento no meio de uma tool call iniciava novo turno sob a flag quebrada e descartava até o raciocínio do turno atual, causando esquecimento, repetição e escolhas estranhas de ferramentas.
- Descartar blocos de thinking continuamente causava cache misses nas requisições seguintes, o que se acredita ter gerado os relatos separados de limites de uso drenando mais rápido que o esperado.
- O diagrama (`Resume after idle: intended vs actual`) compara Turnos 2–6 atravessando `idle > 1h`: o Turno 4 (retomada) é igual nos dois, mas o Atual descarta erroneamente o thinking do Turno 4 no Turno 5 e dos Turnos 4+5 no Turno 6.
- Passou por múltiplas revisões humanas e automatizadas, testes unitários, E2E, verificação automatizada e dogfooding; mascarado por dois experimentos não relacionados (enfileiramento de mensagens server-side exclusivo interno + mudança ortogonal de exibição de thinking que suprimiu o bug na maioria das sessões CLI mesmo em builds externos); morava na interseção entre gestão de contexto, API e extended thinking; levou >1 semana para isolar; corrigido em 10 abr na v2.1.101.
- Teste retroativo do Code Review nos PRs culpados: ao fornecer repositórios adicionais para contexto completo, Opus 4.7 achou o bug e Opus 4.6 não; a Anthropic está lançando suporte a contexto multi-repositório no Code Review.

**O que inferimos para engenharia:**
- Testes de integração multi-turno raramente simulam saltos de relógio de ociosidade (`t + 65m` seguidos de 3 turnos ativos e uma interrupção do usuário no meio de tool use), deixando bugs de transição com estado invisíveis para suítes E2E de caminho feliz.
- Monitorar a taxa de cache hit especificamente em *sessões retomadas* (`turn_after_resume >= 2`) teria disparado uma anomalia quantitativa imediata em 26 de março — muito antes de se acumularem relatos subjetivos de amnésia.

*O teste de transição de estado abaixo é uma criação original mostrando como capturar bugs persistentes de poda após ociosidade e mutações de prefixo no meio de tool use antes do deploy.*

### Exemplo Prático (Exemplo Criado para Ensino): Teste de Regressão de Imutabilidade de Prefixo Pós-Ociosidade e Cache Hit

- **Cenário:** Você vai lançar um header de poda em sessão ociosa (`clear_thinking_20251015`, `keep:1`) que deve disparar apenas uma vez após >60 minutos de inatividade.
- **Implementação:** Execute um harness de 6 turnos com relógio simulado (Turnos 1–3 ativos → avançar relógio +65m → Turno 4 retomada → Turno 5 interrupção no meio de tool use → Turno 6 ativo) validando emissão do header APENAS no Turno 4, ausência nos Turnos 5–6, preservação dos blocos de thinking nos Turnos 4–6 e prefixo estritamente crescente para o cache.

```text
// Fake-clock multi-turn invariant test (catches sticky idle-prune bug)
test('idle >1h prune fires ONCE and never mutates post-resume prefix', async () => {
  const clock = new FakeClock(0);
  const session = createAgentSession({ clock, idleThresholdMs: 3600_000 });
  await session.send('turn 2'); await session.send('turn 3');

  clock.advance(65 * 60_000); // Cross >1h idle threshold
  const req4 = await session.send('turn 4 resume');
  expect(req4.headers['clear_thinking_20251015']).toEqual({ keep: 1 }); // One-shot OK

  // Edge case: user follow-up while tool call is in flight
  const req5 = await session.sendMidToolFollowUp('turn 5 interrupt');
  const req6 = await session.send('turn 6');
  expect(req5.headers['clear_thinking_20251015']).toBeUndefined();     // Must reset!
  expect(req6.headers['clear_thinking_20251015']).toBeUndefined();
  expect(req6.thinkingBlocksSent).toEqual(['t4', 't5', 't6']);         // No amnesia
  expect(isExactPrefix(req5.serializedPrompt, req6.serializedPrompt)).toBe(true); // Cache hit!
});
```

- **Resultado:** Falha deterministicamente em qualquer implementação com flag grudada, barrando antes do merge tanto a amnésia de raciocínio quanto o dreno de cota por cache misses.

### Como Aplicar Passo a Passo

1. Modele a poda de retomada após ociosidade como transição disparada por borda (consumida imediatamente no envio da requisição), nunca como booleano persistente durante a vida do processo.
2. Escreva testes E2E multi-turno com relógio simulado cobrindo ao menos 3 turnos *após* o intervalo ocioso (>60m), incluindo explicitamente interrupções do usuário no meio de tool calls.
3. Valide no CI a continuidade exata do prefixo de prompt (`isExactPrefix(turnN, turnN+1)`) em todo turno que deveria acertar o cache.
4. Crie alertas para queda na taxa de cache hit pós-retomada (`turn >= 2` após ociosidade) e forneça contexto multi-repositório (harness cliente + spec/servidor da API) ao code review automatizado.

- **Onde usar:** Qualquer harness de agente LLM com estado que combine prompt caching com extended thinking, compactação de histórico ou poda de contexto em sessões ociosas.
- **Quando evitar:** Chamadas stateless de turno único à API ou prompts sem cache onde a estabilidade de prefixo entre turnos não impacta custo nem continuidade de raciocínio.
- **Verificação:** Inspecione as requisições de API capturadas nos Turnos 4 (retomada), 5 (interrupção em tool call) e 6: confirme que `keep:1` aparece estritamente no Turno 4 e os tokens lidos do cache sobem normalmente nos Turnos 5 e 6.

### Trade-Offs

- **Podar thinking antigo ao retomar após >1h ocioso vs. preservar sempre todo o histórico de raciocínio?** Poda única após despejo de cache economiza tokens não cacheados e latência na retomada, mas introduz complexidade de estado entre camadas onde um único bug de reset destrói tanto os cache hits quanto a continuidade do raciocínio.
- **Revisão de PR em repositório único vs. contexto multi-repositório no Code Review com IA?** Revisão multi-repositório adiciona custo de indexação e contexto, mas o próprio teste retroativo da Anthropic provou que ela foi o fator decisivo para o Opus 4.7 detectar um bug na costura cliente/API que escapou de revisores humanos e de repositório único.

### Erros Comuns e Anti-Padrões

- Testar lógica de poda de contexto apenas no primeiro turno da retomada sem verificar os turnos N+1 e N+2 (exatamente os turnos em que flags persistentes mutam prefixos e quebram o cache).
- Validar builds externos apenas em ambientes internos rodando experimentos server-side divergentes (como filas internas de mensagens ou flags de exibição na UI) que mascaram silenciosamente bugs de produção.

### Conexões no Cérebro

- **[updates] ai-engineering** (inference-optimization): Estende a orientação de prompt caching do Cap. 9 de AIE com um modo real de falha em produção: um header persistente de poda de thinking invalidou prefixos a cada turno, transformando uma otimização em cache misses contínuos e dreno de cota.
- **[confirms] philosophy-design** (information-hiding-and-leakage): Confirma o alerta de Ousterhout sobre vazamento entre módulos: acoplamento implícito entre estado de contexto no cliente, headers de API e extended thinking venceu revisões locais até o contexto multi-repositório expor o contrato inteiro.
- **[confirms] legacy-code** (characterization-tests): Reforça o foco de Feathers em testes de caracterização comportamental entre costuras: testes unitários passaram enquanto a interação com estado após intervalos ociosos quebrava.

---

## 4. Como um Limite de Concisão de 25/100 Palavras Custou 3% de Qualidade de Código Entre Modelos

- **Seção original:** A system prompt change to reduce verbosity
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-claude-code-quality-postmortem#verbosity-prompt-ablation-regression

> **Em linguagem simples:** Ao ajustar o Claude Code para conter a verbosidade natural do Opus 4.7, a Anthropic adicionou um limite rígido de palavras ao system prompt (`≤25 palavras` entre chamadas de ferramenta, `≤100 palavras` na resposta final). Evals estreitas pré-lançamento não detectaram o dano, mas ablações linha a linha em uma suíte mais ampla expuseram uma queda de 3% tanto no Opus 4.6 quanto no Opus 4.7 — além de vazamento acidental para o Sonnet 4.6.

### Teoria Completa e Raciocínio

Todo modelo de fronteira chega com idiossincrasias comportamentais próprias que exigem calibração prévia do harness. No **Claude Opus 4.7**, a Anthropic já havia observado no lançamento que ele tende a ser bem mais verboso que o antecessor: essa elaboração extra ajuda em problemas difíceis, mas gera mais tokens de saída. Semanas antes do lançamento, a equipe ajustou o Claude Code usando três alavancas distintas: **treinamento do modelo**, **prompting** e **melhoria da UX de thinking no produto**.

Uma adição específica ao system prompt lançada junto com o **Opus 4.7 em 16 de abril** — em combinação com outras alterações simultâneas de prompt — causou impacto negativo desproporcional na inteligência de código: `“Length limits: keep text between tool calls to ≤25 words. Keep final responses to ≤100 words unless the task requires more detail.”` Embora o time tenha feito várias semanas de testes internos sem regressões no conjunto inicial de avaliações, a instrução não havia sido submetida a ablação contra uma suíte mais ampla nem isolada apenas para o Opus 4.7 — afetando simultaneamente **Sonnet 4.6**, **Opus 4.6** e **Opus 4.7**.

Durante a investigação do postmortem, a Anthropic rodou **ablações sistemáticas de prompt** — removendo linhas individuais do system prompt para medir o efeito isolado de cada uma — em um **conjunto mais amplo de avaliações**. Uma dessas avaliações revelou uma **queda concreta de 3% tanto para o Opus 4.6 quanto para o Opus 4.7**. A Anthropic reverteu o prompt imediatamente no **release de 20 de abril (v2.1.116)**. O episódio ilustra uma propriedade não óbvia de modelos agênticos de código: comprimir agressivamente o texto entre chamadas de ferramenta e a resposta final não corta apenas conversa supérflua — interage com outras restrições do prompt e degrada o desempenho de engenharia.

### Princípio e Regra

- **Trate Linhas de System Prompt Como Código Isolado por Modelo e Sob Ablação:** Nunca lance restrições globais de estilo ou tamanho para todos os modelos sem isolar ajustes específicos ao ID do modelo-alvo e rodar evals de ablação linha a linha em uma suíte ampla de benchmarks. *(Instruções de prompt interagem de forma não linear com o estilo de raciocínio e outras regras; uma instrução pensada para frear a verbosidade de um modelo pode reduzir silenciosamente a acurácia de código em vários pontos percentuais em toda a frota.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O Opus 4.7 tende a ser bem verboso em relação ao antecessor — o que o torna mais inteligente em problemas difíceis, mas produz mais tokens de saída.
- Três alavancas de redução de verbosidade usadas antes do lançamento: treinamento do modelo, prompting e melhoria da UX de thinking no produto.
- Instrução exata do system prompt lançada em 16 de abril: 'Length limits: keep text between tool calls to ≤25 words. Keep final responses to ≤100 words unless the task requires more detail.'
- Em combinação com outras mudanças de prompt, prejudicou a qualidade de código em Sonnet 4.6, Opus 4.6 e Opus 4.7 apesar de semanas de testes internos sem regressões no conjunto inicial de evals.
- Ablações linha a linha do prompt em uma suíte mais ampla revelaram uma queda de 3% tanto no Opus 4.6 quanto no Opus 4.7; revertido imediatamente no release de 20 de abril.

**O que inferimos para engenharia:**
- Resolver verbosidade na camada de UX (resumos recolhíveis ou renderização compacta de diffs) é estruturalmente mais seguro do que limites rígidos de palavras no system prompt, pois a apresentação na UI não interfere na trajetória de geração de tokens do modelo.
- Agrupar várias edições de system prompt em um único PR de lançamento obscurece qual frase causou regressão; diffs atômicos por regra com ablação automatizada leave-one-out são essenciais conforme o prompt do harness cresce.

*O registro de prompts com gating por modelo e a matriz de ablação leave-one-out abaixo são criações originais operacionalizando os achados de 20 de abril da Anthropic e a regra de model-gating no CLAUDE.md.*

### Exemplo Prático (Exemplo Criado para Ensino): Registro de System Prompt com Gating por Modelo e CI de Ablação Linha a Linha

- **Cenário:** Você quer reduzir a verbosidade de saída de um modelo recém-lançado (`opus-4.7`) sem degradar silenciosamente modelos anteriores (`opus-4.6`, `sonnet-4.6`) nem lançar interações de prompt não medidas.
- **Implementação:** Armazene diretivas de prompt como regras estruturadas e versionadas com allowlists explícitas de `targetModels` (proibindo ajustes específicos sem gating), e rode um job de ablação no CI avaliando `baseline`, `candidate` e `candidate - rule_i` na suíte ampla de código por modelo.

```text
PROMPT_RULES:
  - id: opus47_concise_formatting
    targetModels: ["claude-opus-4-7"]   # Enforced by CLAUDE.md & linter: NEVER wildcard!
    preferredLever: "ui_collapse"       # Prefer UX over hard word-count caps
    text: "..."

CI ABLATION MATRIX (FAIL PR IF ANY MODEL DROPS > 0.5%):
  Variant                       | Sonnet 4.6 | Opus 4.6 | Opus 4.7
  ------------------------------+------------+----------+---------
  baseline                      |   68.4%    |  61.8%   |  71.2%
  + length_limit_25_100 (bug)   |   66.9%    |  58.8%   |  68.2%  <-- -3.0% FAIL!
  - length_limit_25_100 (ablat) |   68.4%    |  61.8%   |  71.2%  <-- Culprit isolated
```

- **Resultado:** Bloqueia vazamento entre modelos no momento do lint e isola a frase exata causadora da regressão via ablação por modelo antes do lançamento.

### Como Aplicar Passo a Passo

1. Prefira controles de apresentação na camada de UX (narração recolhível entre ferramentas, dobra estruturada de diffs) em vez de limites rígidos de palavras no system prompt ao controlar verbosidade.
2. Exija que toda regra de prompt específica de modelo tenha gate explícito de `targetModels` (codificado no `CLAUDE.md` e validado em revisão automatizada).
3. Rode uma suíte ampla de avaliações por modelo a cada diff de system prompt — nunca confie apenas em testes curtos ou verificação em um único modelo.
4. Ao lançar atualizações com várias linhas ou investigar quedas, execute ablações leave-one-out linha a linha para isolar efeitos de interação.

- **Onde usar:** Harnesses multi-modelo de agentes, assistentes de IDE e aplicações LLM em produção onde system prompts compartilhados evoluem junto com novos lançamentos de modelos.
- **Quando evitar:** Tarefas estritas de extração estruturada (conformidade com JSON schema) em que concisão faz parte do contrato objetivo do schema, e não de um corte arbitrário na explicação ou raciocínio.
- **Verificação:** Confirme que todo PR que altera o system prompt anexa deltas das evals amplas por modelo e comprova ausência de diretivas sem gating direcionadas à peculiaridade de um único modelo.

### Trade-Offs

- **Controlar verbosidade via limites de palavras no system prompt vs. UX do produto / treinamento?** Limites de palavras no prompt são imediatos e cortam tokens de saída na hora, mas carregam risco oculto de regressão de inteligência (-3% aqui); dobrar texto na UI preserva o raciocínio intacto, enquanto treinamento alinha concisão de forma limpa com maior custo de engenharia.
- **System prompt único compartilhado entre modelos vs. módulos de prompt isolados por modelo?** Um único prompt compartilhado parece mais simples de manter, mas vaza silenciosamente ajustes feitos para um modelo (como a verbosidade do Opus 4.7) para todos os modelos anteriores em produção (Sonnet 4.6, Opus 4.6).

### Erros Comuns e Anti-Padrões

- Adicionar limites rígidos de palavras (`≤25 palavras`) entre chamadas de ferramenta do agente sem testes de ablação em suíte ampla para cada modelo servido.
- Lançar um contorno para a peculiaridade de um modelo novo globalmente no system prompt compartilhado sem isolá-lo pelo ID daquele modelo.

### Conexões no Cérebro

- **[updates] ai-engineering** (prompt-engineering): Atualiza o Cap. 5 de AIE com evidência empírica de 2026 mostrando que restrições de concisão no prompt podem causar queda silenciosa de 3% em evals de código via interações, exigindo ablação por linha e gating por modelo.
- **[confirms] ai-engineering** (evaluation-methodology): Confirma o Cap. 3 de AIE: suítes estreitas de avaliação deixam passar regressões sutis induzidas por prompt; apenas suítes amplas multi-modelo combinadas a ablações controladas as revelam com confiabilidade.

---

## 5. Governança de Release para Harnesses de Agentes de IA: Dogfooding Público, Períodos de Soak e Transparência

- **Seção original:** Going forward
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-claude-code-quality-postmortem#harness-release-governance

> **Em linguagem simples:** Prevenir regressões silenciosas no harness exige mudar como produtos agênticos são construídos, testados internamente, revisados e lançados: a equipe precisa rodar o build público exato, toda edição de prompt precisa de evals amplas por modelo e gating por modelo, mudanças com tradeoff de inteligência precisam de soak periods e rollouts graduais, e traces externos via `/feedback` mais canais transparentes fecham o ciclo.

### Teoria Completa e Raciocínio

A seção final do postmortem da Anthropic traduz as três causas raiz em um plano operacional de sete pilares para entregar harnesses de código com confiabilidade. Primeiro, **paridade de dogfooding no build público**: como experimentos server-side exclusivos internos (enfileiramento de mensagens) e builds experimentais de UI mascararam o bug de thinking ocioso dos engenheiros da Anthropic, uma **parcela maior da equipe interna passará a usar o build público exato do Claude Code** em vez de versões internas de teste. Segundo, **Code Review multi-repositório**: apoiada no teste retroativo em que o Opus 4.7 achou o bug entre camadas ao receber contexto completo de múltiplos repositórios, a Anthropic está aprimorando sua ferramenta interna de Code Review com suporte multi-repositório e entregando essa melhoria aos clientes.

Terceiro, **controles de engenharia sobre mudanças de prompt**: a Anthropic passará a rodar uma **suíte ampla de evals por modelo para toda mudança de system prompt** no Claude Code, manterá **ablações linha a linha** para quantificar o efeito de cada frase e construiu **ferramental novo para facilitar revisão e auditoria de prompts**. Quarto, **gating explícito por modelo codificado no `CLAUDE.md`**: a equipe adicionou orientação direta no `CLAUDE.md` do repositório para garantir que mudanças específicas de modelo fiquem restritas apenas ao modelo-alvo. Quinto, **disciplina de release para tradeoffs de inteligência**: qualquer alteração que possa trocar inteligência por outra métrica passará a exigir **períodos de soak**, **suíte mais ampla de evals** e **rollouts graduais** para detectar problemas cedo.

No sexto e sétimo pilares, a Anthropic fortalece a confiança e o ciclo diagnóstico externo: criou o perfil **`@ClaudeDevs` no X** (espelhado em **threads centralizadas no GitHub**) para explicar decisões de produto e seu raciocínio em profundidade, e agradeceu explicitamente aos usuários que usaram o comando **`/feedback`** ou publicaram exemplos concretos e reprodutíveis online — reconhecendo que esses relatos foram o que permitiu identificar e corrigir os três problemas, acompanhado do reset de limites de uso dos assinantes em 23 de abril.

### Princípio e Regra

- **Aplique Higiene de Release de Sistemas Distribuídos a Harnesses de IA:** Entregue toda mudança em harness de agente passando por dogfooding no build público, configuração isolada por modelo, ablações de prompt por modelo, revisão multi-repositório, períodos de soak, rollouts graduais e feedback estruturado com traces de usuários. *(Cada uma das três regressões atravessou barreiras tradicionais de testes unitários e E2E; apenas defesa em profundidade combinando evals, paridade de dogfooding, rollouts faseados e telemetria externa reprodutível fecha essa brecha.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Parcela maior da equipe interna usará o build público exato do Claude Code (em vez da versão usada para testar recursos novos).
- Aprimoramento da ferramenta interna de Code Review (contexto multi-repositório) e entrega da versão melhorada aos clientes.
- Controles mais rígidos em system prompts: suíte ampla de evals por modelo para toda mudança de system prompt, continuidade das ablações linha a linha e novo ferramental para revisar e auditar prompts.
- Orientação adicionada ao `CLAUDE.md` garantindo que mudanças específicas de modelo sejam restritas ao modelo-alvo.
- Para qualquer mudança que possa envolver tradeoff contra inteligência: períodos de soak, suíte mais ampla de evals e rollouts graduais.
- Criação do `@ClaudeDevs` no X para explicar decisões de produto e seu raciocínio em profundidade, compartilhando as mesmas atualizações em threads centralizadas no GitHub.
- Usuários que usaram `/feedback` ou postaram exemplos específicos e reprodutíveis online permitiram identificar e corrigir os problemas; reset dos limites de uso para todos os assinantes em 23 de abril.

**O que inferimos para engenharia:**
- Colocar a regra de gating por modelo diretamente no `CLAUDE.md` reflete uma realidade da engenharia nativa de IA: quando os próprios agentes de código abrem PRs no repositório do harness, guardrails arquiteturais precisam morar em instruções legíveis por agentes além de linters no CI.
- Um comando estruturado `/feedback` no produto que anexa estado sanitizado da sessão (linha do tempo de turnos, estatísticas de cache hit, flags ativas, hash do prompt efetivo) transforma reclamações vagas em redes sociais em relatórios de bug reprodutíveis.

*O pipeline de release em 7 barreiras abaixo é uma criação original sintetizando todos os sete compromissos da seção 'Going forward' da Anthropic.*

### Exemplo Prático (Exemplo Criado para Ensino): Pipeline de Release em 7 Barreiras para Harness de Agentes

- **Cenário:** Seu time lança atualizações semanais em uma CLI de agente de código cobrindo prompts, headers de cache e parâmetros padrão em três famílias de modelos.
- **Implementação:** Conecte sete barreiras automatizadas e organizacionais em todo release do harness para que nenhuma mudança que afete inteligência chegue a 100% dos usuários sem gating por modelo, prova de ablação, revisão multi-repositório, dogfooding no build público e soak gradual.

```text
HARNESS RELEASE PIPELINE (ALL 7 GATES REQUIRED):
[1] CLAUDE.md + Lint  : Model-specific prompt/config edits MUST carry explicit model_id gate
[2] Prompt Audit Diff : Human-readable prompt diff tool + line-by-line ablation report
[3] Broad Per-Model   : Run full eval suite across EVERY served model (not target model only)
[4] Multi-Repo Review : Run AI Code Review with client + API + backend repos attached
[5] Public Dogfooding : >=40% of internal staff run exact public build (zero hidden flags)
[6] Staged Soak       : 5% -> 25% -> 100% rollout with 48-72h soak on intelligence tradeoffs
[7] Open Feedback Loop: In-product `/feedback` trace capture + public decision changelog
```

- **Resultado:** Captura quedas de prompt entre modelos, bugs de estado persistente e trocas impopulares de padrão enquanto o raio de impacto é mínimo — e dá aos usuários contexto técnico claro quando tradeoffs mudam.

### Como Aplicar Passo a Passo

1. Divida o dogfooding interno em dois anéis explícitos: um anel experimental para recursos novos e um anel obrigatório no build público exato (flags e binários idênticos aos clientes externos).
2. Codifique regras de gating por modelo no `CLAUDE.md` (e em checagens de lint no CI) para que nem humanos nem agentes de código apliquem contornos de um modelo globalmente.
3. Proteja todo diff de system prompt com evals amplas por modelo, ablações linha a linha e ferramental dedicado de revisão e auditoria de prompts.
4. Exija períodos de soak e rollouts graduais (canário -> parcial -> GA) para qualquer mudança em esforço de raciocínio, headers de cache, poda de contexto ou system prompts, publicando o raciocínio das decisões em canal técnico dedicado.

- **Onde usar:** Qualquer time de engenharia operando um agente de código, SDK ou assistente multi-modelo em produção com releases frequentes de prompts e orquestração.
- **Quando evitar:** Protótipos internos iniciais com poucos usuários de teste onde períodos de soak de vários dias e dogfooding em múltiplos anéis geram burocracia sem risco real em produção.
- **Verificação:** Audite os últimos 5 PRs do harness e confirme: (a) ao menos um anel interno rodou o build público exato, (b) diffs de prompt trouxeram notas de evals amplas por modelo e (c) ajustes específicos de modelo estavam isolados por ID do modelo.

### Trade-Offs

- **Entregas semanais rápidas no harness vs. períodos obrigatórios de soak + ablações amplas por modelo?** Períodos de soak e ablações em toda a frota desaceleram ajustes de prompt e padrões em alguns dias e elevam o custo de computação de evals no CI, mas evitam semanas de erosão de confiança e resets caros de cota para assinantes.
- **Dogfooding interno em builds de ponta vs. exigir uma coorte grande no build público?** Dogfooding de ponta acelera feedback sobre recursos inéditos, mas cega silenciosamente o time para bugs exclusivos de produção sempre que experimentos internos de servidor ou UI alteram os caminhos de execução.

### Erros Comuns e Anti-Padrões

- Deixar 100% da equipe interna rodando builds experimentais cheios de flags para que ninguém dentro da empresa vivencie o binário real do cliente.
- Tratar relatos negativos em redes sociais ou no `/feedback` como 'percepção subjetiva' só porque as evals estão verdes, em vez de capturar traces reprodutíveis de sessão.

### Conexões no Cérebro

- **[confirms] ai-engineering** (evaluate-ai-systems): Confirma o Cap. 4 de AIE: qualidade de IA em produção não pode depender apenas de evals offline — exige combinar suítes amplas offline, rollouts canário, fases de soak e feedback real de usuários.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Conecta-se diretamente às fitness functions contínuas do Cap. 6 de FSA2: ablações de prompt por modelo, linters de gating por modelo e checagens de cache hit pós-ociosidade automatizam a governança da qualidade de produtos de IA.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected Official Chart) — Performance em Código Agêntico por Nível de Esforço (Opus 4.7 vs. Opus 4.6)

- **O que mostra:** Um gráfico de linhas/pontos plotando Score (%) de código agêntico autônomo no eixo Y (0–80%) contra Total de tokens no eixo X (0–200k+) para Opus 4.7 (`low`, `medium`, `high`, `xhigh`, `max`) e Opus 4.6 (`low`, `medium`, `high`, `max`).
- **Como ler:** Compare verticalmente no mesmo orçamento de tokens para ver o ganho geracional (Opus 4.7 fica ~10+ pontos acima do Opus 4.6 em toda a faixa) e acompanhe cada curva da esquerda para a direita para achar o 'joelho' de ganho forte vs. a cauda achatada (`xhigh` → `max` no Opus 4.7 quase dobra os tokens por ganho modesto).
- **Insight central:** Visualiza por que `xhigh` (Opus 4.7) e `high` (demais modelos) ficam no joelho ideal de padrão: derrubar o Opus 4.6 para `medium` sacrifica nota relevante de código, enquanto empurrar o Opus 4.7 de `xhigh` para `max` dobra o consumo de tokens com retornos decrescentes.

```text
Score (%)  [Anthropic internal autonomous agentic coding evaluation]
 80 |
    |                                         xhigh (~71%)                     max (~75%)
 70 |                              high (~65%)   O-----------------------------------O  Opus 4.7
    |                   med (~57%)   O----------'
 60 |          low (~51%) O---------'                 max (~62%)
    |               O----'                 high (~55%)  *  Opus 4.6
 50 |                    med (~49%)         *----------'
    |                       *--------------'
 40 |               *------'
    |          low (~40%)
 20 |
  0 +---------------+---------------+---------------+---------------+------------------>
    0              50k            100k            150k            200k     Total tokens
  (Coordinates approx. read from official chart; Opus 4.7 defaults to xhigh, others to high)
```

### Figure 2 (Inspected Official Sequence Diagram) — Retomada Após Ociosidade (>1h): Poda Única Pretendida vs. Bug Persistente de Cache

- **O que mostra:** Linhas do tempo turno a turno lado a lado (Turno 2, Turno 3, `idle > 1h`, Turno 4 retomada, Turno 5, Turno 6) comparando o comportamento Pretendido (esquerda) contra o Bug Real (direita) entre blocos `system`, `user/tool`, `thinking (sent)`, `thinking (dropped by keep:1)`, `thinking (wrongly dropped)` e `new this turn`.
- **Como ler:** Acompanhe de cima para baixo atravessando a faixa `idle > 1h`. O Turno 4 (retomada) é idêntico nos dois lados: o thinking pré-ociosidade é descartado uma vez via `keep:1`. Observe os Turnos 5 e 6: à esquerda (Pretendido), o thinking dos Turnos 4 e 5 permanece `[THK]`, mantendo o prefixo imutável com cache hit; à direita (Real), o thinking pós-retomada vira `[!!]` (descartado erroneamente), mutando o prefixo a cada turno.
- **Insight central:** Um único diagrama explica os dois sintomas relatados ao mesmo tempo: apagar retroativamente blocos de thinking nos Turnos 5 e 6 causa amnésia turno a turno E invalida o prefixo do prompt cache a cada turno, drenando limites de uso mais rápido.

```text
Legend: [SYS]=system  [U/T]=user/tool  [THK]=thinking(sent)  [---]=dropped(keep:1)
        [!!]=thinking(WRONGLY dropped -> cache miss!)        [NEW]=new this turn

                  INTENDED (one-shot prune)             ACTUAL BUG (sticky keep:1)
Turn 2     : [SYS][U/T][THK][U/T][NEW]             | [SYS][U/T][THK][U/T][NEW]
Turn 3     : [SYS][U/T][THK][U/T][THK][U/T][NEW]   | [SYS][U/T][THK][U/T][THK][U/T][NEW]
--------------------------- idle > 1h (prompt cache evicted) ---------------------------
Turn 4 res : [SYS][U/T][---][U/T][---][U/T][THK][U/T][NEW]
             (identical on both sides: old pre-idle thinking pruned once via keep:1)

Turn 5     : [SYS][U/T][---][U/T][---][U/T][THK][U/T][THK][U/T][NEW]   <- CACHE HIT!
   Actual  : [SYS][U/T][---][U/T][---][U/T][ !!][U/T][THK][U/T][NEW]   <- CACHE MISS!

Turn 6     : [SYS][U/T][---][U/T][---][U/T][THK][U/T][THK][U/T][THK][U/T][NEW] <- HIT
   Actual  : [SYS][U/T][---][U/T][---][U/T][ !!][U/T][ !!][U/T][THK][U/T][NEW] <- MISS!
```

## Comparativo das Três Regressões no Harness do Claude Code (Março–Abril de 2026)

| Dimensão | 1. Esforço Padrão (`high` -> `medium`) | 2. Bug de Cache Pós-Ociosidade (`keep:1`) | 3. Prompt de Concisão (`≤25/≤100 palavras`) |
| --- | --- | --- | --- |
| Janela ativa e versão da correção | 4 mar – 7 abr (revertido para `xhigh`/`high`) | 26 mar – 10 abr (corrigido em `v2.1.101`) | 16 abr – 20 abr (revertido em `v2.1.116`) |
| Modelos impactados | Sonnet 4.6, Opus 4.6 | Sonnet 4.6, Opus 4.6 | Sonnet 4.6, Opus 4.6, Opus 4.7 |
| Mecanismo de causa raiz | Redução do `effort` padrão na Messages API contra latência de cauda; usuários ficaram no padrão mesmo com avisos e `ultrathink` | `clear_thinking_20251015` + `keep:1` após >1h ocioso ficou grudado em todo turno (e em mensagens no meio de tool use) | Limite rígido de palavras no system prompt compartilhado interagiu com outras edições sem gating por modelo |
| Sintomas visíveis aos usuários | Claude Code pareceu menos inteligente em tarefas difíceis | Esquecimento, repetição, escolhas estranhas de ferramentas e limites drenando mais rápido (cache misses contínuos) | Queda na qualidade de código (-3% em eval no Opus 4.6 e Opus 4.7) |
| Por que escapou antes do lançamento | Evals internas mostraram pequena queda média com grande ganho de latência; subestimou-se a inércia do padrão | Caso de borda (>1h ocioso), costura entre repositórios, mascarado por experimentos internos de fila e exibição de thinking | Semanas de testes internos + suíte inicial estreita não acusaram regressão até ablações mais amplas |
| Salvaguarda permanente | Padrão em `xhigh` (Opus 4.7) / `high` (demais); soak periods, evals mais amplas, rollouts graduais, `@ClaudeDevs` | Dogfooding do build público por mais da equipe + contexto multi-repositório no Code Review (detectado pelo Opus 4.7) | Evals amplas por modelo + ablações linha a linha + ferramental de auditoria + gating por modelo no `CLAUDE.md` |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#prompt-engineering** (2026-04-23): Traz prova concreta de produção em abril de 2026 de que uma instrução curta de concisão (`≤25 palavras` entre tool calls, `≤100 palavras` na resposta final) interagiu com outras edições de prompt causando queda de 3% em qualidade de código no Opus 4.6 e 4.7 — estabelecendo gating por modelo e ablações linha a linha como higiene obrigatória de prompt engineering.
- **[UPDATES] ai-engineering#inference-optimization** (2026-04-23): Documenta dois modos reais de falha ao otimizar custo e latência de inferência agêntica: reduzir o esforço padrão em tempo de teste (`high` → `medium`) esbarra em forte inércia dos padrões, enquanto uma otimização com estado de prompt caching (`clear_thinking_20251015` + `keep:1`) que muta prefixos a cada turno sai pela culatra gerando cache misses contínuos e dreno acelerado de cota.
- **[CONFIRMS] ai-engineering#evaluate-ai-systems** (2026-04-23): Confirma que suítes offline estreitas e builds internos divergentes no dogfooding deixam passar regressões reais multi-turno (sessões ociosas >1h, rollouts sobrepostos, interações de prompt), validando a necessidade de evals amplas por modelo, dogfooding do build público, períodos de soak, rollouts graduais e traces estruturados via `/feedback`.
- **[CONFIRMS] philosophy-design#information-hiding-and-leakage** (2026-04-23): Confirma o alerta de Ousterhout sobre complexidade entre fronteiras em sistemas de IA: o bug do `clear_thinking_20251015` morava na costura tripla entre gestão de contexto do cliente, cache da API e extended thinking, escapando de revisões humanas e automatizadas em repositório único até o Opus 4.7 receber contexto multi-repositório.
