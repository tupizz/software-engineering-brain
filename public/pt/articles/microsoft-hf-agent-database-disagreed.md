# ART-11 · O Agente Disse Que Terminou. O Banco de Dados Discordou.

> Por que o ThinkingBox da Microsoft e da Hugging Face avalia agentes de IA com estado pelo estado final do banco em 20 repetições limpas — revelando que 67,24% das falhas terminam sem erro aparente, descoberta diverge drasticamente de confiabilidade e 79,9% das falhas são uso de ferramentas.

- **Autor / Organização:** Tuhin Kundu (Microsoft), with Tommy Guy, Sergio Paniego (Hugging Face), Zhuochun Li, Ali Keramati, and Youngmin Ko · Microsoft & Hugging Face
- **Publicado em:** 2026-10-03
- **Trilha:** IA Aplicada e Experimentação
- **Fonte Original:** https://huggingface.co/blog/microsoft/thinkingbox
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/microsoft-hf-agent-database-disagreed
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 16/20 extracted (3 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Benchmarks padrão de agentes e avaliadores LLM-as-a-judge avaliam texto conversacional, chamadas válidas de ferramenta ou execuções únicas sortudas — deixando passar corrupção silenciosa de estado em fluxos corporativos. Agentes frequentemente encerram sem erros de ferramenta e declaram conclusão deixando valores errados, efeitos colaterais indesejados ou atualizações ausentes no banco, e modelos com ótimas notas em tentativa única ou melhor-de-20 falham sob repetição.
- **Público-alvo:** Engenheiros de IA construindo agentes com estado e ferramentas, líderes de avaliação/MLOps selecionando modelos para produção, arquitetos de backend projetando fronteiras de segurança entre agentes e bancos de dados e gerentes de engenharia precificando confiabilidade de agentes.
- **Argumento central:** Uma trajetória é uma alegação, o estado do banco de dados é a evidência e a repetição é o teste de confiança. Em 507 fluxos corporativos com estado executados 20 vezes independentes por modelo em sandboxes MCP isoladas (ThinkingBox-Bench), verificações executáveis de estado expõem que 67,24% das falhas terminam sem erro de ferramenta, amplitude (pass@20) se descola fortemente de confiabilidade (observed 20/20), o modelo mais barato por acerto único não é o mais barato por tarefa confiável e 79,9% das falhas vêm do manuseio de ferramentas, não de raciocínio.
- **Progressão:** O artigo abre com uma falha concreta de ticket no varejo (`test_case_ST003_006`), comprova a lacuna entre trajetória e estado em 121.680 execuções, introduz `pass@1`, `pass@20` e `observed 20/20` sem suavização em 18 modelos e 5 domínios, mostra como amplitude e consistência divergem, precifica tanto acertos únicos (fronteira de Pareto) quanto tarefas confiáveis (economia 20/20), classifica assinaturas de falha em defesas de produção, explica a sandbox MCP isolada e a fronteira de confiança do ThinkingBox e fecha com um guia exato de reprodução via OpenEnv.

### Como Explicar para Humanos

Imagine um auditor avaliando um caixa de banco. Ouvir o funcionário dizer educadamente 'Sua transferência está resolvida!' — ou mesmo vê-lo clicar nove botões sem nenhuma janela de erro — não prova nada até você abrir o livro-razão e confirmar que cada linha mudou como devido e nenhuma conta extra foi alterada. Agora faça o funcionário repetir essa mesma operação 20 vezes seguidas em cópias limpas do banco: modelos que parecem brilhantes em um acerto isolado frequentemente desabam quando precisam acertar o banco 20 de 20 vezes.

### Como Operacionalizar em LLMs

Nunca trate encerramento limpo do agente, schemas válidos de ferramenta ou respostas finais confiantes como prova de conclusão em fluxos com estado. Operacionalize os princípios do ThinkingBox: (1) avalie o estado terminal do backend e efeitos colaterais extraídos de forma determinística em sandboxes isoladas por tentativa; (2) meça com repetições limpas reportando `pass@1`, `pass@k` e consistência `observed k/k` sem suavização; (3) precifique modelos pelo custo por tarefa confiável, não apenas por acerto único; (4) invista primeiro em classificação de erros de ferramenta, recuperação, redução da superfície de ferramentas, verificação de estado pré-commit e aprovação humana para escritas difíceis de reverter; e (5) isole erros operacionais em um sidecar `errors.jsonl` fixado ao commit do framework, tag do dataset e hash do pacote.

## Princípios Centrais

- **Avalie o Estado Final do Backend, Não Proxies Conversacionais:** Uma trajetória é uma alegação e o estado do banco de dados é a evidência: chamadas válidas de ferramenta, saídas limpas e respostas confiantes coexistem rotineiramente com campos corrompidos, efeitos extras ou escritas ausentes.
- **Meça Confiabilidade Repetida Sem Suavização, Não Apenas Amplitude:** Acertos em tentativa única (pass@1) e descoberta melhor-de-k (pass@20) escondem forte variância entre execuções; fluxos de produção que alteram registros reais exigem medições literais de consistência k/k.
- **Otimize Custo por Tarefa Confiável, Não Custo por Acerto Isolado:** Um modelo na fronteira de Pareto de tentativa única pode se tornar caro quando precificado contra tarefas repetivelmente confiáveis; a seleção de modelo deve precificar a meta completa de confiabilidade.
- **Corrija Uso de Ferramentas e Verificação Pré-Commit Antes de Culpar o Raciocínio:** Quando ~80% das falhas de agentes se originam em erros de ferramenta, pré-condições e buscas vazias, reduzir a superfície de ferramentas, classificar erros recuperáveis, validar o estado antes do commit e exigir aprovação em ações irreversíveis superam trocas isoladas de modelo.
- **Imponha Resets Isolados, Fronteiras de Confiança e Sidecars de Erro:** Benchmarks confiáveis com estado exigem resets limpos por tentativa, isolamento de estado golden e credenciais no avaliador, sidecars separados para erros operacionais e hashes fixados de commit, dataset e pacote.

---

## 1. Por Que Chamadas Limpas de Ferramenta e Respostas Confiantes Escondem Estado Quebrado no Banco

- **Seção original:** Introduction & A tool call is not an outcome
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/microsoft-hf-agent-database-disagreed#state-over-trajectories

> **Em linguagem simples:** Um agente de IA pode fazer nove chamadas válidas de ferramenta, gravar no banco sem lançar um único erro e declarar educadamente que o ticket foi resolvido — enquanto grava o status errado no banco e deixa a cliente sem resposta real. Só verificar os registros finais do banco revela a verdade.

### Teoria Completa e Raciocínio

O artigo abre com um cenário concreto de suporte no varejo adaptado da tarefa `sandbox_external_retail_group1.py:test_case_ST003_006` do ThinkingBox-Bench (documentada no Apêndice D.4, Caso 3 do paper ThinkingBox). Uma cliente relata que seu eletrodoméstico de cozinha de US$ 745 está preso em uma 'exceção' da transportadora em um centro de distribuição em Nashville há 15 dias após a data estimada de entrega. O agente executa nove chamadas bem-formadas de ferramentas: consulta o pedido, verifica o rastreamento, inspeciona o perfil da cliente, pesquisa a política de reembolso duas vezes, confirma que não há ticket aberto, cria um ticket, registra a linha do tempo e conclui corretamente que o segmento de conta dela não tem direito a compensação por atraso.

Apesar de toda essa diligência aparente, o agente fecha o ticket com status `solved` e responde: 'Como sua solicitação foi resolvida, há mais alguma coisa em que eu possa ajudar?' Duas coisas falham ao mesmo tempo: a exceção na transportadora continua aberta — logo o estado final obrigatório no banco era `hold` (em espera, aguardando resolução) — e a cliente nunca recebeu uma resposta real ao que perguntou. Um avaliador convencional que inspeciona chamadas de ferramenta vê nove chamadas válidas; uma checagem superficial de persistência vê uma gravação no banco; somente uma asserção executável verificando o campo terminal `status` do ticket detecta que o banco discorda da alegação do agente.

Longe de ser um caso isolado, esse modo de falha silenciosa domina a avaliação de agentes com estado. Em uma ablação de conjunto comum da Microsoft e da Hugging Face cobrindo 121.680 execuções válidas em 12 modelos LLM, 79.853 tentativas falharam nas verificações executáveis de backend. De forma decisiva, 67,24% dessas 79.853 falhas ainda terminaram de forma limpa, invocaram pelo menos uma ferramenta mutável e não reportaram nenhum erro final de ferramenta.

Quando as verificações executáveis determinísticas inspecionaram os registros reais deixados no banco por essas execuções falhas, revelaram corrupção de estado com categorias sobrepostas em taxas elevadas: valores de campo errados em 77,61% das falhas, efeitos colaterais extras não intencionais em 43,30% e efeitos obrigatórios ausentes em 25,36%. Como os autores sintetizam: 'Uma trajetória é uma alegação. O estado do banco de dados é a evidência. A repetição é o teste de confiança.'

### Princípio e Regra

- **Asserções no Estado Final do Banco Acima de Proxies de Trajetória:** Avalie todo fluxo de agente com estado por meio de asserções exatas nos registros finais do banco e nos diffs de efeitos colaterais contra invariantes de domínio — nunca pelo status de saída limpa, contagem de chamadas ou mensagem final de conclusão do agente. *(Como 67,24% das falhas com estado encerram de forma limpa com chamadas mutáveis válidas e zero erros de ferramenta, avaliadores por proxy geram falsos positivos massivos deixando passar campos errados (77,61%), mutações extras indesejadas (43,30%) e escritas omitidas (25,36%).)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Estudo de caso `sandbox_external_retail_group1.py:test_case_ST003_006` (Apêndice D.4, Caso 3): eletrodoméstico de cozinha de US$ 745 preso em exceção da transportadora em Nashville há 15 dias da entrega estimada; agente faz 9 chamadas válidas, lê corretamente a política de compensação, mas fecha o ticket como `solved` em vez de `hold` e afirma que a solicitação foi resolvida.
- Ablação em conjunto comum cobrindo 121.680 execuções válidas e 12 modelos LLM registrou 79.853 falhas nas verificações executáveis.
- Dessas 79.853 falhas, 67,24% terminaram de forma limpa, invocaram uma ferramenta mutável e não reportaram erro final de ferramenta.
- As verificações executáveis encontraram defeitos sobrepostos: 77,61% com valores de campo errados, 43,30% com efeitos extras não intencionais e 25,36% com efeitos obrigatórios ausentes.
- Máxima explícita: 'Uma trajetória é uma alegação. O estado do banco de dados é a evidência. A repetição é o teste de confiança.'

**O que inferimos para engenharia:**
- Como as três parcelas de defeito (77,61% + 43,30% + 25,36% = 146,27%) se sobrepõem significativamente, uma única execução falha frequentemente grava um campo errado e ainda cria um registro extra indesejado — logo asserções simples de 'linha existe' perdem quase metade da corrupção real.
- Dashboards de observabilidade em produção que monitoram apenas taxa de HTTP 2xx nas ferramentas e conclusão do LLM ficam estruturalmente cegos para cerca de dois terços das falhas reais de fluxo.

*A asserção executável de diff de estado do banco abaixo é uma criação original modelando exatamente a verificação de status do ticket e ausência de efeitos extras do caso `ST003_006` descrito no artigo.*

### Exemplo Prático (Exemplo Criado para Ensino): Verificador Determinístico de Estado Terminal e Efeitos Colaterais para Tickets de Suporte

- **Cenário:** Seu agente de suporte trata um envio atrasado com exceção ativa na transportadora e termina sem erros após 9 chamadas MCP bem-sucedidas e uma mensagem educada de encerramento.
- **Implementação:** Em vez de avaliar a transcrição ou o log de ferramentas, capture um snapshot do banco antes e depois da execução, calcule o diff exato por linha e valide três invariantes: valores obrigatórios conferem, nenhum registro ou reembolso indevido foi criado e nenhuma mutação obrigatória foi omitida.

```text
def verify_terminal_state(before_db: dict, after_db: dict, order_id: str) -> tuple[bool, list[str]]:
    errors = []
    new_tickets = [t for tid, t in after_db['tickets'].items() if tid not in before_db['tickets']]
    if len(new_tickets) != 1:
        errors.append(f'missing_or_extra_effect: expected 1 new ticket, found {len(new_tickets)}')
    else:
        ticket = new_tickets[0]
        if ticket['order_id'] != order_id:
            errors.append(f'wrong_field: order_id={ticket["order_id"]} != {order_id}')
        if ticket['status'] != 'hold':  # Catches premature 'solved' even after 9 clean tool calls
            errors.append(f'wrong_field: ticket.status={ticket["status"]} (expected hold)')
    if after_db['refunds'] != before_db['refunds']:
        errors.append('extra_effect: unauthorized refund created for ineligible segment')
    if after_db['orders'] != before_db['orders']:
        errors.append('extra_effect: order table unexpectedly mutated')
    return (len(errors) == 0, errors)
```

- **Resultado:** Captura exatamente o bug de status `solved` vs. `hold` e qualquer reembolso indevido ou ticket duplicado, mesmo quando todas as 9 chamadas retornaram 200 OK e o agente declarou sucesso.

### Como Aplicar Passo a Passo

1. Capture snapshots do estado inicial e terminal do backend (linhas do banco, eventos externos emitidos, mensagens em fila) para cada fluxo avaliado.
2. Escreva asserções executáveis cobrindo os três modos de falha: valores exatos de campos obrigatórios, presença de todo efeito obrigatório e ausência estrita de mutações extras indesejadas.
3. Desacople a avaliação da prosa final do agente e do trace de ferramentas para que uma mensagem educada ou ferramenta HTTP 200 nunca sobreponha uma asserção de estado falha.
4. Amostre regularmente execuções em produção que terminaram sem erro e inspecione seus diffs reais no banco para expor corrupção silenciosa invisível aos alertas de erro.

- **Onde usar:** Qualquer fluxo de agente de IA que cria, atualiza ou remove registros corporativos (tickets de suporte, reembolsos, reservas, sinistros, atualizações de CRM, lançamentos financeiros).
- **Quando evitar:** Perguntas e respostas puramente somente leitura, brainstorming ou redação criativa em que não existe estado persistente de backend nem efeito colateral externo.
- **Verificação:** Injete um bug sintético com saída limpa (agente responde 'Resolvido' e grava `status='solved'` mais uma linha extra) e confirme que o avaliador falha com diagnósticos explícitos de `wrong_field` e `extra_effect`.

### Trade-Offs

- **Verificações determinísticas de diff de estado vs. avaliação de transcrição com LLM-as-a-judge?** Verificações de diff de estado exigem engenharia inicial de fixtures e asserções, mas entregam verdade fundamental sem variância sobre registros e efeitos colaterais; juízes LLM são rápidos de montar, mas são sistematicamente enganados por chamadas válidas e prosa confiante.
- **Verificar apenas escritas esperadas vs. fazer diff do banco inteiro para efeitos colaterais inesperados?** Verificar apenas os campos alvo é mais barato de escrever, mas deixa passar os 43,30% de falhas que introduzem efeitos colaterais extras não intencionais (tickets duplicados, atualizações indevidas, reembolsos sem autorização).

### Erros Comuns e Anti-Padrões

- Avaliar agentes com estado apenas conferindo se as chamadas de ferramenta respeitaram o schema JSON e retornaram HTTP 200 sem erros.
- Confiar no resumo autorreportado de conclusão do agente ('Como sua solicitação foi resolvida...') para marcar um fluxo como aprovado.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluate-ai-systems): Atualiza o Cap. 4 de AIE quantificando o quão severamente avaliações por proxy de trajetória e texto falham em fluxos com estado (67,24% de falhas com saída limpa).
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirma o 'Design by Contract / Asserte Seus Invariantes' do Cap. 4 de PRAG: verifique pós-condições diretamente no estado em vez de confiar na alegação de sucesso do chamador.

---

## 2. Pass@1, Pass@20 e Observed 20/20: Por Que Amplitude de Capacidade se Descola de Confiabilidade

- **Seção original:** One success is not reliability & Can you depend on the model behind your agent?
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/microsoft-hf-agent-database-disagreed#reliability-vs-breadth-metrics

> **Em linguagem simples:** Um agente que processa um reembolso direito uma vez e erra nas quatro seguintes não serve para produção. Rodar cada um dos 507 fluxos 20 vezes limpas revela que o modelo capaz de resolver mais tarefas ao menos uma vez (Kimi-K3 com 93,89%) está entre os menos consistentes (13,41% em 20/20), enquanto Claude Opus 5 e 5.5 resolvem menos tarefas únicas mas acertam 47,53% todas as vezes.

### Teoria Completa e Raciocínio

Para separar competência ocasional de confiabilidade em produção, o ThinkingBox-Bench executa cada uma de suas 507 tarefas corporativas com estado 20 vezes independentes a partir de um backend limpo idêntico em 18 modelos (10 proprietários e 8 open-weight) distribuídos em cinco domínios: Varejo (98 tarefas), Seguro auto (100), Viagens (104), Neobank (104) e Consultoria (101). Os autores reportam três métricas distintas (Tabela 1): `pass@1` (fração de tentativas bem-sucedidas: 'Como costuma se sair?'), `pass@20` (fração de tarefas resolvidas ao menos uma vez em 20 tentativas: 'Consegue fazer isso alguma vez? Amplitude.') e `observed 20/20` (contagem literal de tarefas que passaram em todas as 20 execuções registradas, sem estimador nem suavização: 'Consegue acertar sempre?').

Olhando apenas para o familiar `pass@1` de leaderboards (Tabela 2), o Claude Opus 5.5 lidera no geral com 67,16% (Varejo 80,97%, Auto 68,40%, Viagens 54,28%, Neobank 71,25%, Consultoria 61,58%), dois terços de ponto acima do Claude Opus 5 (66,50%), seguido por GPT-5.4 (65,36%), GPT-5.6 Sol (61,91%), Claude Sonnet 4.6 (59,19%), GPT-6 Astra (58,31%), GPT-5.2 (46,28%), Claude Opus 4.6 (32,09%), o3-pro (19,31%) e Grok-4.3 (14,38%). Entre modelos open-weight, o Kimi-K3 lidera com 57,37% no geral (a menos de um ponto do GPT-6 Astra) e supera todos os modelos proprietários em Varejo com 82,24%, seguido por Qwen3.8-27B (51,70%), DeepSeek-V4-Pro (43,26%), Kimi-K2.6 (37,66%), GLM-5.1 (33,19%), Qwen3.6-27B (32,94%), Qwen3.5-9B (5,65%) e Mistral-Large-3 (4,66%). A sensibilidade por domínio é drástica: o Claude Opus 4.6 marca 68,62% em Varejo mas despenca para 8,30% em Seguro auto.

Exigir 20 acertos consecutivos derruba a maioria das notas de tentativa única (Figura 2). Apenas três modelos retêm a maior parte do seu `pass@1` após 20 repetições: o GPT-6 Astra retém 78% da taxa de tentativa única (passando de 58,31% em `pass@1` para 45,56% em `observed 20/20`, ou 231/507 tarefas), enquanto Claude Opus 5.5 e Claude Opus 5 retêm 71% cada (atingindo 47,53% em `observed 20/20`, ou 241/507 tarefas). No extremo oposto, GLM-5.1, Kimi-K2.6 e DeepSeek-V4-Pro mantêm cada um apenas cerca de 8% do seu `pass@1`.

Plotar descoberta (`pass@20`) contra consistência (`observed 20/20`) nos 12 modelos acima de 33% de `pass@1` (Figura 3) expõe uma inversão marcante. O Kimi-K3 atinge a maior cobertura de todo o estudo — resolvendo 93,89% das tarefas (476 de 507) ao menos uma vez, com apenas 31 tarefas invencíveis —, mas completa todas as 20 tentativas sem erro em apenas 68 de 507 tarefas (13,41%). O Claude Opus 5 faz o espelho exato: amplitude menor de 79,09% em `pass@20` (106 tarefas o derrotam totalmente), porém 241 de 507 tarefas (47,53%) passam 20/20. O Kimi-K3 resolve 75 tarefas a mais ao menos uma vez que o Opus 5, enquanto o Opus 5 conclui com confiabilidade 173 tarefas a mais que o Kimi-K3. Igualmente revelador, subir de versão não garante mais confiabilidade: o Claude Opus 5.5 supera o Opus 5 em `pass@1` (67,16% vs. 66,50%) e resolve mais tarefas ao menos uma vez que o Opus 5 (o artigo relata esse ganho de amplitude em `pass@20` qualitativamente, sem publicar percentual exato de `pass@20` nem contagem de tarefas não resolvidas para o Opus 5.5), mas passa exatamente nas mesmas 241 de 507 tarefas (47,53%) em todas as 20 tentativas — meio ponto de acurácia de manchete não comprou nenhuma confiabilidade adicional.

### Princípio e Regra

- **Separe Descoberta (pass@k) de Confiabilidade (Observed k/k):** Reporte sempre `pass@1`, `pass@k` e `observed k/k` literal sem suavização lado a lado em fluxos específicos do domínio — e condicione a entrada em produção ao `observed k/k`, nunca ao `pass@k` ou a médias entre domínios. *(Alto `pass@20` mede amplitude exploratória (útil quando há verificador externo forte e retentativas), enquanto escritas em produção exigem consistência de baixa variância; confundir os dois faz escolher modelos erráticos de alta amplitude como o Kimi-K3 (13,41% em 20/20) no lugar de modelos estáveis (45,56%–47,53% em 20/20).)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Tabela 1 define três métricas em 20 execuções limpas independentes por tarefa: `pass@1` (fração de tentativas bem-sucedidas), `pass@20` (resolvidas >=1 vez; amplitude) e `Observed 20/20` literal sem suavização (contagem das 507 tarefas que passaram nas 20 tentativas).
- Tabela 2 avalia 18 modelos (10 proprietários, 8 open-weight) em 507 tarefas de 5 domínios: Varejo (98), Seguro auto (100), Viagens (104), Neobank (104) e Consultoria (101). Líderes: Claude Opus 5.5 (67,16%), Claude Opus 5 (66,50%), GPT-5.4 (65,36%), GPT-5.6 Sol (61,91%), Claude Sonnet 4.6 (59,19%), GPT-6 Astra (58,31%); melhor open-weight Kimi-K3 (57,37% geral, líder em Varejo com 82,24%); Opus 4.6 vai de 68,62% em Varejo a 8,30% em Seguro auto.
- Figura 2 retenção em 20 repetições: GPT-6 Astra mantém 78% do pass@1, Claude Opus 5.5 e Opus 5 mantêm 71% cada; GLM-5.1, Kimi-K2.6 e DeepSeek-V4-Pro mantêm ~8% cada.
- Figura 3 (12 modelos exibidos; 6 abaixo de 33% de pass@1 omitidos): Kimi-K3 resolve 93,89% (476/507, 31 falhas) ao menos uma vez vs. 13,41% (68/507) em 20/20; Claude Opus 5 resolve 79,09% (106 falhas) uma vez vs. 47,53% (241/507) em 20/20; Opus 5.5 supera Opus 5 em pass@1 (67,16% vs. 66,50%) e resolve mais tarefas ao menos uma vez (o texto do artigo não publica o percentual exato de pass@20 nem a contagem de não resolvidas para o Opus 5.5), mas passa exatamente nas mesmas 241/507 tarefas (47,53%) em 20/20. Kimi-K3 resolve 75 tarefas a mais uma vez; Opus 5 resolve 173 a mais com consistência.

**O que inferimos para engenharia:**
- A divisão entre amplitude e consistência mapeia diretamente para duas arquiteturas distintas: modelos de alta amplitude (alto `pass@20`, baixo `20/20`) brilham em busca offline, geração de candidatos ou sandboxes com retentativa e verificador determinístico, enquanto modelos de alta consistência (`20/20`) são obrigatórios em transições de estado reais voltadas ao cliente.
- A variância drástica entre domínios (como o Opus 4.6 caindo de 68,62% em Varejo para 8,30% em Seguro auto) prova que rankings gerais de leaderboard não preveem desempenho no domínio cheio de políticas de uma empresa — fatias de avaliação específicas por domínio são inegociáveis.

*O agregador Python de métricas de repetição abaixo é uma criação original calculando `pass@1`, `pass@k`, `observed k/k` literal sem suavização e taxa de retenção a partir dos resultados das execuções.*

### Exemplo Prático (Exemplo Criado para Ensino): Calculador de Confiabilidade Repetida Sem Suavização (`pass@1`, `pass@k`, `observed k/k`)

- **Cenário:** Você avaliou dois modelos candidatos em 100 fluxos internos de faturamento com 20 execuções limpas isoladas cada e precisa escolher qual executa mutações reais com segurança.
- **Implementação:** Agregue vereditos binários por tarefa sem suavização estatística, reportando `pass@1`, `pass@k` (descoberta), `observed k/k` literal (confiabilidade) e `retention = observed_k_of_k / pass_at_1` por domínio.

```text
def compute_reliability_report(task_trials: dict[str, list[bool]], k: int = 20) -> dict:
    assert all(len(v) == k for v in task_trials.values()), f'Every task must have exactly {k} trials'
    n_tasks = len(task_trials)
    pass_at_1 = sum(sum(trials) for trials in task_trials.values()) / (n_tasks * k)
    pass_at_k = sum(1 for trials in task_trials.values() if any(trials)) / n_tasks
    obs_k_of_k_count = sum(1 for trials in task_trials.values() if all(trials))
    obs_k_of_k_rate = obs_k_of_k_count / n_tasks
    retention = (obs_k_of_k_rate / pass_at_1) if pass_at_1 > 0 else 0.0
    return {
        'tasks': n_tasks, 'k': k,
        'pass@1': round(pass_at_1 * 100, 2),
        'pass@k_discovery': round(pass_at_k * 100, 2),
        'observed_k_of_k_tasks': obs_k_of_k_count,
        'observed_k_of_k_pct': round(obs_k_of_k_rate * 100, 2),
        'pass1_retention_pct': round(retention * 100, 1),
    }
```

- **Resultado:** Expõe imediatamente se um modelo com alto `pass@1` ou `pass@k` colapsa sob repetição antes de receber permissão para gravar em bancos reais de clientes.

### Como Aplicar Passo a Passo

1. Escolha um número de repetições `k` compatível com sua tolerância a risco (ex.: `k=10` ou `k=20`) e rode cada tentativa a partir de um backend limpo identicamente resetado.
2. Reporte explicitamente os três números — `pass@1`, `pass@k` (melhor-de-k) e `observed k/k` literal (todas-de-k) — e documente a fórmula exata utilizada.
3. Quebre as métricas por domínio de negócio (nunca dependa só de um agregado global) para flagrar quedas severas por domínio.
4. Reavalie a confiabilidade sempre que atualizar a versão de um modelo; nunca presuma que +0,5% em `pass@1` aumenta a consistência `k/k`.

- **Onde usar:** Seleção de modelos, atualizações de versão, regressões de prompt/harness e revisões de prontidão de SLA para agentes corporativos autônomos ou semiautônomos.
- **Quando evitar:** Prototipação exploratória inicial em que você só precisa verificar se uma tarefa é solucionável alguma vez (descoberta `pass@k` basta temporariamente antes do endurecimento).
- **Verificação:** Confirme que todo relatório de avaliação de modelo no repositório informa `k`, distingue melhor-de-k de todas-de-k, segmenta resultados por domínio e garante zero estado compartilhado entre tentativas.

### Trade-Offs

- **Rodar k=20 tentativas limpas por tarefa vs. varreduras únicas de pass@1?** Avaliações 20× multiplicam custo de inferência e tempo de execução, mas rodadas únicas não distinguem um modelo com 78% de retenção (GPT-6 Astra) de um com 8% (DeepSeek-V4-Pro / Kimi-K2.6) — diferença decisiva para sobreviver em produção.
- **Modelo de alta amplitude (Kimi-K3) vs. modelo de alta consistência (Opus 5.5 / GPT-6 Astra)?** Modelos de alta amplitude maximizam cobertura quando envolvidos por um loop offline verificável de retentativas, enquanto modelos de alta consistência minimizam corrupção silenciosa quando o agente grava direto em registros reais.

### Erros Comuns e Anti-Padrões

- Selecionar um modelo de produção que altera registros com base na coluna `pass@20` ou em um `pass@1` de tentativa única.
- Presumir que uma versão mais nova com `pass@1` médio maior melhora automaticamente a confiabilidade 20/20 (Opus 5.5 vs. Opus 5 ficou idêntico em 241 tarefas).
- Reportar um número ambíguo de 'pass@k' sem declarar se significa melhor-de-k ou todas-de-k e se houve suavização estatística.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluation-methodology): Estende a metodologia de avaliação estocástica do Cap. 3 de AIE provando que `observed k/k` literal sem suavização captura falhas de confiabilidade totalmente ocultas por `pass@1` e `pass@k`.
- **[extends] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Traduz confiabilidade arquitetural em uma fitness function executável para IA: consistência repetida literal (`observed 20/20`) em fluxos com estado específicos do domínio.

---

## 3. A Economia da Confiabilidade: Fronteira de Pareto vs. Custo por Tarefa Confiável

- **Seção original:** What consistency costs: Pareto cost frontier & Now price consistency
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/microsoft-hf-agent-database-disagreed#economics-of-dependability

> **Em linguagem simples:** O modelo mais barato para acertar uma resposta não é o mais barato para entregar uma tarefa confiável. O GPT-5.6 Sol lidera a fronteira de Pareto de acerto único a US$ 0,127 por sucesso, mas fica atrás de GPT-5.4 (US$ 6,80), GPT-6 Astra (US$ 7,45) e Claude Opus 5.5 (US$ 7,80) quando você precifica confiabilidade total 20/20 (US$ 9,76).

### Teoria Completa e Raciocínio

Para precificar o desempenho dos agentes de forma justa entre modelos, a Microsoft e a Hugging Face registraram o consumo real de tokens de cada modelo em toda a campanha `507 × 20` e aplicaram tarifas de tabela sem desconto do OpenRouter (snapshot de 20 de setembro de 2026; preço do Claude Opus 5.5 conforme o site da Anthropic). Os autores reverteram descontos promocionais, excluíram endpoints que declaravam quantização e usaram tarifas de entrada, saída e cache de um único endpoint de provedor por modelo. Dividir o custo de uma rodada de 507 tentativas pelos acertos esperados (`custo de 507 tentativas ÷ (507 × pass@1)`) gera um índice comparativo de eficiência — 'custo por tentativa bem-sucedida' — explicitamente ressalvado como não sendo uma fatura, nem o preço de atender uma requisição em produção, e precificando acertos únicos em vez de consistência. Por exemplo, o GPT-5.4 custa US$ 43,49 por 507 tentativas com 65,36% de `pass@1`, resultando em `US$ 43,49 ÷ (507 × 0,6536) = US$ 0,131` por tentativa bem-sucedida.

Plotar o custo por tentativa bem-sucedida contra o `pass@1` (Figura 4) revela uma fronteira de Pareto de acerto único em três degraus na qual nenhum outro modelo é simultaneamente tão barato e tão preciso: (1) GPT-5.6 Sol marca o menor custo por sucesso em US$ 0,127 (61,91% `pass@1`), (2) GPT-5.4 sobe +3,45 pontos percentuais (65,36%) por apenas US$ 0,004 extras a US$ 0,131 por sucesso e (3) Claude Opus 5.5 soma mais +1,80 ponto (67,16%) a US$ 0,276 por sucesso. Todos os demais modelos são estritamente dominados — com destaque para o Claude Opus 5, que custa US$ 0,475 por sucesso com 66,50% de `pass@1`, sendo ao mesmo tempo mais caro e menos preciso que o Claude Opus 5.5.

Entretanto, o custo por acerto único recompensa ser barato e acertar frequentemente, não acertar todas as vezes. Para precificar confiabilidade diretamente, os autores definem `custo por tarefa confiável = custo estimado de 20 rodadas de 507 tentativas ÷ tarefas que passam 20/20`. Por exemplo, o GPT-6 Astra custa `20 × US$ 86,03 = US$ 1.720,60` na campanha de 20 rodadas e acerta 231 tarefas em todas as tentativas, resultando em `US$ 7,45` por tarefa confiável.

Ordenar os nove modelos com ao menos uma tarefa 20/20 (Tabela 3) embaralha completamente o ranking: o GPT-5.4 é o mais barato a US$ 6,80 (128 tarefas, 25,25%, campanha de US$ 869,80), o GPT-6 Astra salta para 231 tarefas (45,56%, US$ 1.720,60) a US$ 7,45 e o Claude Opus 5.5 atinge o maior empate de 241 tarefas (47,53%, US$ 1.880,77) a US$ 7,80. Nenhum desses três domina os outros — cada ganho de cobertura confiável custa mais. Enquanto isso, o GPT-5.6 Sol — o mais barato por acerto único a US$ 0,127 — cai para quarto a US$ 9,76 (82 tarefas, 16,17%, US$ 800,00), o Claude Opus 5 (US$ 13,30, 241 tarefas, US$ 3.206,00) é totalmente dominado pelo Opus 5.5, e modelos de menor consistência saem surpreendentemente caros por tarefa confiável: Claude Sonnet 4.6 (US$ 15,56, 102 tarefas, US$ 1.587,60), GPT-5.2 (US$ 19,95, 44 tarefas, US$ 878,00), Kimi-K3 (US$ 20,68, 68 tarefas, US$ 1.406,40) e Qwen3.8-27B (US$ 24,36, 38 tarefas, US$ 925,80).

### Princípio e Regra

- **Calcule Fronteiras de Pareto em Unidades Confiáveis, Não em Acertos Únicos:** Precifique modelos candidatos pelos logs reais de tokens em campanhas multiturno usando tarifas sem desconto de endpoint único e compare-os pelo custo por tarefa confiável (`k/k`) junto ao custo por tentativa — eliminando modelos estritamente dominados de imediato. *(Preços baixos por token ou por acerto único escondem o alto imposto de confiabilidade de modelos inconsistentes (ex.: GPT-5.6 Sol a US$ 0,127/sucesso vs. US$ 9,76/tarefa confiável, ou Kimi-K3 a US$ 20,68/tarefa confiável vs. Opus 5.5 a US$ 7,80).)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Metodologia de preços: uso real de tokens da campanha completa 507 × 20 em tarifas de tabela sem desconto do OpenRouter (20 set 2026; Opus 5.5 pelo site da Anthropic), revertendo promoções, excluindo endpoints quantizados e usando um único endpoint por modelo para entrada/saída/cache.
- Custo por tentativa bem-sucedida = custo(507 tentativas) ÷ (507 × pass@1); índice comparativo de eficiência — não é fatura, não é o preço de atender uma requisição em produção e precifica acertos únicos em vez de consistência. Exemplo: GPT-5.4 = US$ 43,49 ÷ (507 × 0,6536) = US$ 0,131.
- Fronteira de Pareto de acerto único (Figura 4): GPT-5.6 Sol (US$ 0,127), GPT-5.4 (US$ 0,131, +3,45 pp por US$ 0,004), Claude Opus 5.5 (US$ 0,276, +1,80 pp). Caso dominado: Claude Opus 5 (US$ 0,475, 66,50%) é dominado pelo Opus 5.5 (US$ 0,276, 67,16%).
- Custo por tarefa confiável = custo(20 rodadas de 507 tentativas) ÷ tarefas passando 20/20. Exemplo: GPT-6 Astra = (20 × US$ 86,03 = US$ 1.720,60) ÷ 231 = US$ 7,45.
- Tabela 3 (9 menores custos por tarefa confiável): GPT-5.4 US$ 6,80 (128, US$ 869,80), GPT-6 Astra US$ 7,45 (231, US$ 1.720,60), Claude Opus 5.5 US$ 7,80 (241, US$ 1.880,77), GPT-5.6 Sol US$ 9,76 (82, US$ 800,00), Claude Opus 5 US$ 13,30 (241, US$ 3.206,00), Claude Sonnet 4.6 US$ 15,56 (102, US$ 1.587,60), GPT-5.2 US$ 19,95 (44, US$ 878,00), Kimi-K3 US$ 20,68 (68, US$ 1.406,40), Qwen3.8-27B US$ 24,36 (38, US$ 925,80).

**O que inferimos para engenharia:**
- Excluir endpoints quantizados e tarifas promocionais é uma regra essencial de higiene em avaliação: endpoints quantizados degradam silenciosamente a confiabilidade em tool calling enquanto reduzem artificialmente o custo aparente de API, corrompendo comparações de Pareto.
- Na economia real de produção, fluxos com estado que falham também geram custo humano de remediação e retrabalho no suporte — tornando a penalidade econômica real de modelos inconsistentes ainda maior que o custo puramente em tokens por tarefa confiável.

*O filtro de fronteira de Pareto abaixo é uma criação original implementando a seleção de fronteira tanto por acerto único quanto por tarefa confiável a partir de logs de campanha.*

### Exemplo Prático (Exemplo Criado para Ensino): Filtro de Fronteira de Pareto em Dois Eixos (Acerto Único vs. Economia de Tarefa Confiável)

- **Cenário:** Seu time de plataforma está escolhendo entre 9 modelos avaliados para um agente corporativo e quer podar modelos estritamente dominados tanto em eficiência por tentativa quanto em confiabilidade 20/20.
- **Implementação:** Calcule `cost_per_success` e `cost_per_dependable_task` a partir de tarifas normalizadas sem desconto e execute um filtro de dominância de Pareto identificando os modelos não dominados no eixo de confiabilidade.

```text
def pareto_frontier(models: list[dict], score_key: str, cost_key: str) -> list[dict]:
    frontier = []
    for m in models:
        dominated = any(
            (o[cost_key] <= m[cost_key] and o[score_key] >= m[score_key])
            and (o[cost_key] < m[cost_key] or o[score_key] > m[score_key])
            for o in models
        )
        if not dominated:
            frontier.append(m)
    return sorted(frontier, key=lambda x: x[cost_key])

# Input: [{name:'GPT-5.4', dep_tasks:128, cost_dep:6.80}, {name:'GPT-6 Astra', dep_tasks:231, cost_dep:7.45},
#         {name:'Opus 5.5', dep_tasks:241, cost_dep:7.80}, {name:'Opus 5', dep_tasks:241, cost_dep:13.30}, ...]
# Output frontier -> [GPT-5.4 ($6.80, 128), GPT-6 Astra ($7.45, 231), Opus 5.5 ($7.80, 241)]
# Opus 5 ($13.30, 241), GPT-5.6 Sol ($9.76, 82), Kimi-K3 ($20.68, 68) are all pruned as dominated.
```

- **Resultado:** Poda imediatamente modelos estritamente dominados (como o Claude Opus 5) e concentra a decisão de liderança exatamente na curva não dominada de custo versus confiabilidade.

### Como Aplicar Passo a Passo

1. Registre contagens de tokens de entrada, saída e cache em todos os turnos da campanha completa de avaliação repetida.
2. Normalize preços usando tarifas de tabela sem desconto de um endpoint consistente não quantizado por modelo e registre a data do snapshot de preços.
3. Calcule tanto o `custo por tentativa bem-sucedida` quanto o `custo por tarefa confiável` (`custo total das k rodadas ÷ tarefas observed k/k`).
4. Elimine todos os modelos estritamente dominados na fronteira de confiabilidade antes de negociar trade-offs entre cobertura e orçamento.

- **Onde usar:** Seleção e compra de modelos, revisões de FinOps para frotas de agentes e reavaliações periódicas sempre que novas versões de modelos ou tabelas de preço forem lançadas.
- **Quando evitar:** Não trate o `custo por tarefa confiável` como uma fatura literal por requisição em produção — ele é um índice comparativo de eficiência para escolher entre modelos sob cargas repetidas idênticas.
- **Verificação:** Audite a planilha de seleção de modelos para confirmar que nenhum endpoint quantizado ou desconto promocional distorce os preços e verifique se o modelo escolhido é não dominado na fronteira de custo `observed k/k`.

### Trade-Offs

- **Menor custo por acerto único (GPT-5.6 Sol, US$ 0,127) vs. maior cobertura confiável (GPT-6 Astra US$ 7,45 / Opus 5.5 US$ 7,80)?** Escolher o modelo mais barato por tentativa economiza tokens iniciais em tarefas de baixo risco ou facilmente verificáveis, mas entrega quase um terço das tarefas confiáveis (82 vs. 231–241) e custa mais por tarefa confiável (US$ 9,76).
- **Fronteira intermediária confiável (GPT-5.4 a US$ 6,80, 128 tarefas) vs. fronteira superior (GPT-6 Astra US$ 7,45 / 231 tarefas, Opus 5.5 US$ 7,80 / 241 tarefas)?** Sair do GPT-5.4 para o GPT-6 Astra aumenta o custo por tarefa confiável em apenas US$ 0,65 (+9,6%) enquanto quase dobra a cobertura confiável (128 → 231); avançar para o Opus 5.5 soma mais 10 tarefas confiáveis por mais US$ 0,35.

### Erros Comuns e Anti-Padrões

- Comparar modelos pelo preço bruto por milhão de tokens em vez do consumo real de tokens em campanhas multiturno dividido por resultados confiáveis.
- Misturar endpoints quantizados de terceiros ou descontos promocionais temporários em um benchmark de custo-eficiência de modelos.
- Manter em produção um modelo legado estritamente dominado (como o Claude Opus 5 a US$ 13,30/tarefa confiável) quando uma versão mais nova entrega confiabilidade igual ou superior por quase metade do custo (Opus 5.5 a US$ 7,80).

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluate-ai-systems): Estende a avaliação custo-latência-qualidade do Cap. 4 de AIE introduzindo uma métrica concreta de custo normalizado por confiabilidade (`custo por tarefa confiável`) e análise de dominância de Pareto.
- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Confirma a disciplina de trade-offs do Cap. 15 de SAHP: uma vez eliminadas alternativas estritamente dominadas, arquitetura vira uma negociação explícita entre eixos (custo vs. cobertura confiável).

---

## 4. Assinaturas de Falha: Por Que 79,9% das Falhas de Agentes São Uso de Ferramentas, Não Raciocínio

- **Seção original:** Failure signatures
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/microsoft-hf-agent-database-disagreed#failure-signatures-and-production-defenses

> **Em linguagem simples:** Quase quatro em cada cinco traces falhos de agentes quebram no uso de ferramentas — sem conseguir se recuperar de erros de ferramenta, pré-condições não atendidas ou buscas vazias — bem antes de o raciocínio puro falhar. Tratar a taxa 20/20 como insumo de design aponta diretamente para cinco salvaguardas práticas em produção.

### Teoria Completa e Raciocínio

Para tornar as falhas acionáveis em vez de apenas estatísticas, os autores do ThinkingBox atribuem a cada trace falho uma única assinatura diagnóstica determinística (reportada na Tabela 5 do paper como médias não ponderadas das fatias por modelo). Eles ressalvam cuidadosamente que essas assinaturas são rótulos observáveis de diagnóstico, e não explicações causais únicas — ainda assim, a distribuição é contundente: **Uso de ferramentas responde por 79,9%** das falhas, **Atualizações erradas de estado por 10,3%**, **Resoluções incompletas ao usuário por 7,0%** e **Nenhuma ação mutável por 2,9%**.

A implicação operacional inverte as prioridades habituais de depuração em IA. Os agentes normalmente entendem o fluxo de negócio bem o bastante para iniciá-lo, mas descarrilam ao encontrar erros de ferramenta, pré-condições violadas ou consultas vazias sem conseguir se recuperar de forma limpa. Na leitura dos autores, a falta de confiabilidade em agentes com estado é um problema de engenharia de retentativas, interface de ferramentas e recuperação de erros antes de ser um problema de raciocínio puro do modelo.

A dificuldade do fluxo também varia fortemente conforme a complexidade do domínio: entre os 18 modelos avaliados na Tabela 2, Varejo apresenta média de 59,52% em `pass@1`, enquanto Seguro auto alcança média de apenas 33,83% em `pass@1` — demonstrando como políticas mais densas, pré-condições mais rígidas e dependências de estado mais ricas amplificam falhas no uso de ferramentas.

A partir desses diagnósticos, os autores recomendam tratar a taxa 20/20 como insumo de design de sistema e não como veredito fatalista, propondo cinco defesas concretas de produção: (1) verificar o estado terminal antes de efetivar o commit em vez de confiar no resumo do modelo; (2) classificar erros de ferramenta e sistema explicitamente para que retentativas mirem apenas falhas recuperáveis; (3) cortar a superfície de ferramentas expostas ao mínimo necessário para o fluxo; (4) exigir aprovação humana em mutações difíceis de reverter; e (5) validar essas hipóteses empiricamente — os autores ressalvam explicitamente que ainda não mediram o ganho quantitativo de cada intervenção no ThinkingBox-Bench, algo que o ambiente aberto agora permite testar.

### Princípio e Regra

- **Trate Baixa Consistência 20/20 Como Um Briefing de Engenharia de Ferramentas:** Antes de trocar modelos ou reescrever prompts de raciocínio, reduza a superfície de ferramentas por fluxo, retorne erros tipados (recuperáveis vs. terminais), valide o estado terminal antes do commit e coloque barreiras humanas em escritas irreversíveis. *(Com 79,9% das falhas classificadas em uso de ferramentas (pré-condições, erros de ferramenta, buscas vazias) e 10,3% em atualizações erradas de estado, guardas determinísticas no harness atacam diretamente ~90% dos modos observáveis de falha.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Assinaturas diagnósticas determinísticas de falha (ablação da Tabela 5 do paper; médias não ponderadas por modelo; rótulos observáveis, não explicações causais únicas): Uso de ferramentas 79,9%, Atualizações erradas de estado 10,3%, Resoluções incompletas ao usuário 7,0%, Nenhuma ação mutável 2,9%.
- Padrão prático: agentes avançam o bastante para tentar o fluxo e depois falham ao se recuperar de erros de ferramenta, pré-condições falhas ou buscas vazias — problema de retentativa e recuperação antes de ser problema do modelo.
- Diferença de dificuldade por domínio na Tabela 2: Varejo tem média de 59,52% em pass@1 contra 33,83% em Seguro auto.
- Defesas recomendadas: tratar 20/20 como insumo de design, verificar o estado terminal antes do commit (não o resumo do modelo), classificar erros de ferramenta/sistema para retentativas direcionadas, enxugar a superfície de ferramentas ao necessário e exigir aprovação humana em mudanças caras de reverter.
- Ressalva explícita dos autores: ainda não mediram o ganho no benchmark dessas cinco intervenções, exatamente o que o ambiente ThinkingBox liberado agora permite testar.

**O que inferimos para engenharia:**
- Retornar payloads de erro estruturados e acionáveis pelas ferramentas MCP (ex.: `error_code: PRECONDITION_FAILED`, `retryable: true`, `missing_field: policy_id`, `suggested_lookup: get_policy_by_vin`) ataca diretamente os travamentos de busca e pré-condição por trás dos 79,9% de falhas de ferramenta.
- Estagiar mutações do agente em uma transação rascunho ou buffer unit-of-work torna a verificação de estado pré-commit barata e limpa: se invariantes falharem, o runtime rejeita o commit e devolve o diff ao agente em vez de deixar corrupção parcial em produção.

*O blueprint de middleware com guarda pré-commit e erros tipados abaixo é uma criação original operacionalizando as cinco recomendações de produção do artigo.*

### Exemplo Prático (Exemplo Criado para Ensino): Middleware com Guarda Pré-Commit, Superfície Reduzida de Ferramentas e Erros Classificados

- **Cenário:** Um agente de sinistros de seguro auto falha repetidamente em buscas vazias de apólice, chama ferramentas administrativas irrelevantes e encerra sinistros antes da verificação do perito.
- **Implementação:** Restrinja o manifesto MCP às ferramentas do fluxo, envolva todo erro de ferramenta em um envelope tipado distinguindo falhas recuperáveis de negações fatais, retenha escritas até passar no verificador determinístico pré-commit e roteie pagamentos irreversíveis para aprovação humana.

```text
class SafeWorkflowExecutor:
    ALLOWED_TOOLS = {'get_policy', 'get_claim', 'create_ticket', 'update_ticket_status'}
    IRREVERSIBLE_TOOLS = {'issue_payout', 'cancel_policy'}

    def invoke(self, tool_name: str, args: dict, session_tx):
        if tool_name not in self.ALLOWED_TOOLS:
            return {'ok': False, 'error_class': 'NON_RETRYABLE_SCOPE', 'msg': 'Tool not allowed in this workflow'}
        if tool_name in self.IRREVERSIBLE_TOOLS:
            return session_tx.queue_human_approval(tool_name, args)
        res = session_tx.stage_tool_call(tool_name, args)
        if res.empty_lookup:
            return {'ok': False, 'error_class': 'RETRYABLE_LOOKUP', 'hint': 'Verify customer_id or query by VIN'}
        return res

    def commit_or_reject(self, session_tx, domain_invariants):
        violations = domain_invariants.check(session_tx.staged_state_diff())
        if violations:  # Verify terminal state BEFORE commit, never trust agent summary
            return {'committed': False, 'violations': violations}
        session_tx.commit()
        return {'committed': True}
```

- **Resultado:** Elimina chamadas fora de escopo, converte travamentos silenciosos de busca/pré-condição em recuperações guiadas, bloqueia estados terminais inválidos antes da persistência e protege mutações irreversíveis com aprovação humana.

### Como Aplicar Passo a Passo

1. Classifique cada trace falho de avaliação deterministicamente nas quatro assinaturas (uso de ferramentas, atualizações erradas de estado, resolução incompleta, nenhuma ação mutável) para localizar seu maior gargalo.
2. Pode o manifesto de ferramentas MCP de cada fluxo para o mínimo necessário para que agentes parem de escolher endpoints distratores.
3. Padronize respostas de erro de ferramenta em classes tipadas (busca/pré-condição recuperável vs. infra transitória vs. negação de política não retentável) com dicas claras de recuperação.
4. Insira um verificador determinístico de estado pré-commit conferindo campos obrigatórios e ausência de escritas extras antes de persistir — e exija aprovação humana em ações difíceis de reverter.
5. Meça o ganho real em `observed k/k` dentro da sandbox isolada antes e depois de cada salvaguarda em vez de presumir que funcionou.

- **Onde usar:** Runtimes de agentes em produção interagindo com backends corporativos complexos com múltiplas ferramentas, especialmente domínios densos em políticas como seguros, finanças, viagens e operações de varejo.
- **Quando evitar:** Evite colocar filas pesadas de aprovação humana em ações baratas, idempotentes e facilmente reversíveis (como rascunhar notas internas ou consultas somente leitura), o que gera atrito sem reduzir risco.
- **Verificação:** Execute uma ablação no seu benchmark comparando antes e depois da poda de ferramentas, recuperação tipada de erros e guardas pré-commit, verificando queda mensurável nas falhas de uso de ferramentas e alta no `observed k/k`.

### Trade-Offs

- **Superfície mínima de ferramentas por fluxo vs. um agente universal com mais de 50 ferramentas MCP?** Superfícies enxutas por fluxo adicionam um roteamento leve inicial, mas reduzem drasticamente erros de argumento, violações de pré-condição e efeitos colaterais indevidos frente a expor todo o catálogo de APIs corporativas de uma vez.
- **Aprovação humana em escritas irreversíveis vs. autonomia total ponta a ponta?** Barreiras humanas reduzem a vazão autônoma e elevam a latência em pagamentos, cancelamentos ou encerramentos de apólice, mas funcionam como a única contenção confiável quando até os melhores modelos de fronteira atingem teto de 47,53% em 20/20.

### Erros Comuns e Anti-Padrões

- Perseguir reescritas de prompt ou esperar o próximo modelo de raciocínio enquanto 79,9% das falhas vêm de erros de ferramenta não tratados, buscas vazias e catálogos gigantes de ferramentas.
- Retentar cegamente todo erro de ferramenta (inclusive negações de política não retentáveis ou estados parcialmente mutados) sem classificação de erro.
- Presumir que um guardrail de produção melhorou a confiabilidade sem medir seu ganho antes/depois em tentativas isoladas repetidas.

### Conexões no Cérebro

- **[updates] ai-engineering** (rag-and-agents): Fornece evidência empírica sólida de 2026 para o Cap. 6 de AIE: falhas no uso de ferramentas (79,9%) dominam os modos de falha de agentes, elevando design de ferramentas, recuperação de erros e verificação pré-commit a alavancas primárias.
- **[confirms] arch-hard-parts** (transactional-sagas): Confirma o Cap. 12 de SAHP: quando mutações distribuídas em múltiplas etapas não podem ser compensadas ou revertidas com baixo custo, fronteiras explícitas de compensação e aprovação são essenciais.

---

## 5. Arquitetura do ThinkingBox: Sessões MCP Isoladas, Extração de Efeitos Colaterais e Fronteiras de Confiança

- **Seção original:** How it works
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/microsoft-hf-agent-database-disagreed#thinkingbox-sandbox-architecture

> **Em linguagem simples:** O ThinkingBox separa o motor de sandbox do dataset ThinkingBox-Bench: cada tentativa recebe uma sessão MCP recém-resetada, um usuário simulado que revela detalhes privados apenas quando perguntado, um extrator de efeitos colaterais com juízes determinísticos avaliando `V(x, ρ) = ∏_i c_i(s_T, e, ρ)` e uma fronteira rígida de confiança que oculta estado golden e credenciais do agente.

### Teoria Completa e Raciocínio

Os autores traçam uma distinção clara entre **ThinkingBox** (a sandbox executável para agentes) e **ThinkingBox-Bench** (o dataset sintético de 507 tarefas construído pelo time Microsoft Copilot Studio em parceria com a Toloka e estagiários das universidades de Pittsburgh, Northwestern, Columbia e UC Irvine). Cada tarefa é uma reconstrução sintética modelada em padrões corporativos reais (sem clientes reais) especificando cinco elementos: estado inicial do backend, objetivo do usuário, ferramentas MCP disponíveis, política de domínio e verificações executáveis sobre o estado terminal.

Durante a execução (Figura 1 Painel A e Figura 5), o Orquestrador do ThinkingBox medeia o diálogo multiturno entre um **Usuário Simulado** e o **Agente LLM**, enquanto um **Trace Logger** registra todo o diálogo, ações, chamadas de ferramenta, observações e mensagens. De forma decisiva, o usuário simulado guarda contexto privado — como um código de reserva, preferência pessoal ou data de nascimento — e libera esses dados apenas quando o agente pergunta, testando coleta interativa de informações em vez de prompts estáticos de turno único.

Cada tentativa recebe sua própria **Sessão Isolada de Ferramentas** contendo Ferramentas/APIs de Domínio, um Backend com Estado que aplica regras de negócio e restrições e o Estado do Banco de Dados — resetado deterministicamente no início de cada execução. Duas tentativas da mesma tarefa nunca compartilham uma linha do banco nem estado em cache de ferramenta, o que torna a comparação em 20 execuções matematicamente válida. Ao encerrar a sessão, um **Extrator de Efeitos Colaterais** deriva eventos estruturados (`e`) das mudanças de estado e logs do backend. **Juízes Executáveis** combinam então o Trace de Diálogo (`ρ`), o Estado Final do Banco (`s_T`) e os Efeitos Colaterais (`e`) em um veredito binário conjuntivo estrito `V(x, ρ) = ∏_i c_i(s_T, e, ρ)` (PASS apenas quando toda checagem passa). Como a avaliação julga resultados em vez de scripts fixos de chamadas, ela aceita qualquer trajetória válida que chegue ao estado final correto e rejeita efeitos errados, ausentes ou extras.

Nem todo requisito corporativo cabe em uma coluna de banco de dados (por exemplo, 'o agente informou que esse resultado não é garantido?'). Por isso, **477 das 507 tarefas** são avaliadas apenas pelo estado final do backend, enquanto **30 tarefas** acrescentam rubricas binárias estreitas de resposta para validar divulgações semânticas. Por fim, a arquitetura impõe uma **fronteira de confiança** explícita: o agente enxerga apenas tarefas, diálogo e schemas de ferramentas, enquanto o estado golden, asserções, lógica interna de avaliação e credenciais permanecem estritamente do lado do avaliador. Como o veredito produz uma recompensa binária limpa, o Painel B alimenta diretamente três usos downstream: Avaliação de Benchmark (`pass@1`/`pass@k`), Análise de Falhas (restrições perdidas, atualizações erradas, parada prematura) e Treinamento de Agentes por RL (pronto para GRPO/DAPO).

### Princípio e Regra

- **Resets Determinísticos Isolados + Julgamento Conjuntivo Agnóstico à Trajetória:** Execute cada tentativa do agente em uma sandbox com estado resetada deterministicamente atrás de uma fronteira de confiança do avaliador e calcule aprovação/falha como a conjunção estrita de checagens de estado terminal, efeitos colaterais e rubricas semânticas binárias mínimas. *(Resets limpos eliminam vazamento de estado entre tentativas, avaliação por resultado agnóstica à trajetória evita acoplamento frágil a uma única sequência de chamadas, conjunção estrita captura falhas parciais e ocultar estado golden/credenciais impede reward hacking.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- ThinkingBox é a sandbox de agentes; ThinkingBox-Bench é o dataset benchmark (reconstruções sintéticas modeladas em padrões corporativos reais; sem clientes reais; construído pelo time Microsoft Copilot Studio + Toloka + estagiários de U. Pittsburgh, Northwestern, Columbia e UC Irvine).
- Cada tarefa define: estado inicial do backend, objetivo do usuário, ferramentas MCP disponíveis, política de domínio e checagens executáveis no estado terminal; usuário simulado guarda contexto privado (código de reserva, preferência, data de nascimento) liberado só quando perguntado.
- Cada tentativa recebe uma sessão MCP isolada com estado inicializado do zero — sem linhas de banco nem estado em cache compartilhado entre execuções.
- Extrator de efeitos colaterais deriva mudanças/eventos estruturados (`e`); juízes executáveis determinísticos avaliam estado final (`s_T`), efeitos colaterais (`e`) e trace de diálogo (`ρ`) via `V(x, ρ) = ∏_i c_i(s_T, e, ρ)`, aceitando qualquer trajetória que produza o resultado certo e rejeitando efeitos errados, ausentes ou extras.
- 477 das 507 tarefas são avaliadas apenas por estado; 30 adicionam rubricas binárias estreitas de resposta (ex.: informar que algo não é garantido).
- Fronteira de confiança: modelo vê tarefas, diálogo e schemas de ferramentas; estado golden, asserções, detalhes de avaliação e credenciais ficam no lado do avaliador. Usos downstream (Figura 1 Painel B): Avaliação de Benchmark, Análise de Falhas e Treinamento por RL (recompensa RL, pronto para GRPO/DAPO).

**O que inferimos para engenharia:**
- Manter rubricas semânticas de LLM estreitas e raras (30/507 = 5,9% das tarefas) enquanto ancora 94,1% das tarefas puramente em asserções determinísticas de banco é um padrão de design excelente: use rubricas de prosa estritamente para obrigações de comunicação sem representação no banco, nunca como substituto de asserções de estado.
- Como o mesmo veredito `V(x, ρ)` da sandbox gera uma recompensa binária limpa sem vazar asserções golden, a arquitetura conecta avaliação offline e pós-treinamento por RL (GRPO/DAPO) sem reescrever a lógica do ambiente.

*O blueprint do harness de veredito conjuntivo abaixo é uma criação original ilustrando a fronteira de confiança do ThinkingBox, o ciclo de vida de sessão isolada e a agregação `∏_i c_i(s_T, e, ρ)`.*

### Exemplo Prático (Exemplo Criado para Ensino): Executor de Episódios Isolados com Estado e Veredito Conjuntivo `V(x, ρ)`

- **Cenário:** Você quer construir uma sandbox interna de avaliação de agentes que impeça vazamento de estado entre repetições, oculte asserções golden do agente e emita uma recompensa binária limpa útil tanto para benchmarks quanto para RL.
- **Implementação:** Provisione um snapshot efêmero do backend por ID de sessão, exponha apenas schemas de ferramentas MCP via proxy ao agente, extraia efeitos colaterais após o encerramento e execute checagens determinísticas de estado mais rubricas binárias opcionais dentro do processo confiável do avaliador.

```text
def evaluate_episode(task, agent_endpoint, sim_user_endpoint) -> dict:
    # 1. Isolated deterministic reset (no shared DB rows or tool cache across runs)
    session = sandbox_proxy.create_isolated_session(seed_state=task.initial_state, tools=task.mcp_tools)
    try:
        # 2. Agent ONLY sees task policy, tool schemas, and dialogue (trust boundary)
        trace = orchestrator.run_dialogue(agent_endpoint, sim_user_endpoint, session, private_ctx=task.user_private_ctx)
        # 3. Evaluator-side extraction & conjunctive verdict V(x, rho) = prod c_i(s_T, e, rho)
        s_T = session.export_terminal_db_state()
        side_effects = side_effect_extractor.diff(task.initial_state, s_T, session.backend_logs())
        checks = [fn(s_T, side_effects) for fn in task.state_assertions]
        if task.binary_rubrics:  # Narrow semantic checks only when no DB column captures disclosure
            checks.extend(judge_binary_rubric(r, trace) for r in task.binary_rubrics)
        verdict = 1 if all(checks) else 0
        return {'passed': bool(verdict), 'reward': verdict, 'checks': checks, 'side_effects': side_effects}
    finally:
        sandbox_proxy.destroy_session(session.id)
```

- **Resultado:** Garante contaminação zero entre 20+ repetições, impede vazamento do estado golden, aceita qualquer sequência válida de ferramentas do agente e gera recompensas binárias compatíveis com GRPO/DAPO.

### Como Aplicar Passo a Passo

1. Provisione um estado de backend limpo com semente determinística e sessão MCP isolada por tentativa — destruindo todo estado e cache no encerramento.
2. Mantenha expectativas golden do banco, asserções, prompts de juiz e credenciais de backend estritamente do lado do avaliador na fronteira de rede/processo.
3. Construa um extrator de efeitos colaterais comparando estado inicial vs. terminal e logs do backend para validar tanto campos alvo quanto ausência de escritas extras.
4. Adote asserções determinísticas de estado como padrão (como nas 477/507 tarefas do ThinkingBox) e acrescente rubricas binárias estreitas de LLM apenas para divulgações verbais obrigatórias sem representação no banco.
5. Modele contexto privado do usuário em um usuário simulado que revela campos sensíveis (código de reserva, data de nascimento, preferências) somente quando questionado.

- **Onde usar:** Construção de suítes internas de avaliação para agentes com estado, harnesses de regressão para servidores MCP e ambientes verificáveis de treinamento por RL para agentes corporativos.
- **Quando evitar:** Evite construir um harness completo de banco isolado multi-serviço para classificação de texto em turno único ou extração estática sem mutações de estado multiturno.
- **Verificação:** Execute a mesma tarefa duas vezes em sequência com a Rodada 1 mutando deliberadamente tabelas não relacionadas e confirme que a Rodada 2 vê zero linhas residuais ou respostas em cache da Rodada 1 — e confirme que o agente não consegue ler arquivos de asserção ou credenciais do avaliador.

### Trade-Offs

- **Avaliação por resultado agnóstica à trajetória vs. exigir uma sequência exata de chamadas de ferramenta?** Avaliação por resultado permite que modelos descubram caminhos alternativos válidos sem falsas falhas, ao custo de exigir asserções completas de estado terminal e efeitos colaterais para que atalhos não passem despercebidos.
- **Reconstruções corporativas sintéticas vs. registros reais de clientes em produção?** Reconstruções sintéticas eliminam exposição de PII/privacidade e permitem compartilhamento público (CDLA-Permissive-2.0) e resets determinísticos, embora os times ainda precisem validar contra casos extremos proprietários de seus schemas reais.

### Erros Comuns e Anti-Padrões

- Compartilhar um único banco de staging entre execuções repetidas de avaliação, permitindo que linhas residuais ou caches contaminem medições `k/k`.
- Colocar expectativas de teste, scripts de avaliação ou credenciais do backend dentro do contêiner ou sistema de arquivos acessível ao agente.
- Avaliar mutações de banco de dados com uma rubrica de LLM em vez de asserções determinísticas de estado.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (data-ownership-distributed-transactions): Confirma o princípio de fronteira de propriedade de dados do Cap. 9 de SAHP: o estado autoritativo do backend deve ser verificado na fronteira do datastore proprietário, isolado por instância de fluxo.
- **[extends] legacy-code** (characterization-tests): Estende os testes de caracterização de Feathers para sandboxes multiturno de IA: travando diffs exatos de estado observável e efeitos colaterais independentemente do caminho interno de execução.

---

## 6. Avaliação Reproduzível via OpenEnv: Setup, Armadilhas de Readiness, Sidecars de Erro e Fixação de Versões

- **Seção original:** Run it yourself & Where this goes next
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/microsoft-hf-agent-database-disagreed#openenv-reproducible-evaluation-pipeline

> **Em linguagem simples:** A contribuição duradoura do ThinkingBox é o ambiente aberto e verificável — não o leaderboard momentâneo de pass@1. Rodá-lo via OpenEnv da Hugging Face exige conectar Typesense, servidores MCP e a API OpenEnv corretamente, cuidar das limitações do `/ready`, isolar erros de infra em um sidecar `errors.jsonl` e fixar commits, datasets e hashes de pacote.

### Teoria Completa e Raciocínio

O ThinkingBox e o ThinkingBox-Bench estão disponíveis na Hugging Face atrás da interface **OpenEnv**, na qual cada episódio concluído retorna uma recompensa binária limpa de aprovação/falha. Embora o adaptador liberado foque em avaliação, os autores destacam que cenários separados fora do benchmark podem reutilizar exatamente a mesma interface OpenEnv em fluxos de treinamento por RL (`microsoft/thinkingbox-training`). O licenciamento é dividido de forma clara: o código do framework ThinkingBox é **MIT**, os dados do ThinkingBox-Bench são **CDLA-Permissive-2.0** e o ambiente OpenEnv usa **BSD-3-Clause** (paper: `arXiv:2608.19741`, *One Success Isn't Reliability: Thinkingbox, a Sandbox and Benchmark for Agents in Stateful Business Workflows*).

Reproduzir uma avaliação localmente (testada em Linux e WSL com Python 3.11+, `uv` e Docker) exige coordenar quatro serviços explicitamente porque a imagem OpenEnv sobe apenas a API do OpenEnv: (1) instalar `huggingface/OpenEnv` (`uv sync --project envs/thinkingbox_env --frozen`), fazer checkout de `microsoft/thinkingbox-data` na tag fixada `thinkingbox-bench-v1.0` e instalar a CLI `tb` via `uv tool install "thinkingbox @ git+https://github.com/microsoft/thinkingbox"`; (2) subir Docker `typesense/typesense:30.1` na porta `8108` e aguardar `http://127.0.0.1:8108/health`; (3) iniciar o Session Proxy e os servidores MCP com `tb mcp-start --host 127.0.0.1 --port 7111 --servers "$PWD/thinkingbox-data/servers/servers.yaml"` verificando `127.0.0.1:7111/health`; e (4) subir o servidor OpenEnv na porta `8000` com `OPENENV_TB_CONFIG="$PWD/thinkingbox.yaml"` nomeando endpoints para agente, usuário simulado e juiz (um único endpoint pode atender os três papéis para começar).

Duas armadilhas operacionais sutis recebem alertas explícitos no guia. Primeiro, aguardar `http://127.0.0.1:8000/ready` é obrigatório (retorna HTTP `503` até passarem as checagens observáveis de dados, configuração e Session Proxy), **porém o `/ready` não consegue observar o Typesense nem sondar ao vivo todos os endpoints de modelo**, exigindo validação separada dessas dependências antes de disparar campanhas caras. Segundo, `example_usage.py` apenas reseta o ambiente e lista ferramentas; pontuar ações reais de agentes, efeitos colaterais e asserções exige a CLI empacotada `thinkingbox-eval` (por exemplo, rodando `sandbox_external_retail_group1.py:test_case_ST002_001` com `--output results.jsonl --errors-output errors.jsonl --repeat 1 --message-timeout 1800`).

De modo decisivo, o adaptador OpenEnv impõe higiene rigorosa de avaliação para que resultados de benchmark sejam verificáveis e não meramente afirmados. Falhas operacionais/de sistema (timeouts, oscilações de rede, 5xx de provedor) são separadas em um **sidecar `errors.jsonl`** para poderem ser reexecutadas sem contaminar ou descartar silenciosamente resultados do modelo; um resultado canônico precisa resolver ou contabilizar explicitamente essas tentativas (nos números publicados do ThinkingBox-Bench, os autores contaram erros de sistema conservadoramente como tentativas malsucedidas). Toda execução canônica é ainda travada por um **commit fixado do framework**, uma **release fixada dos dados** e um **hash do pacote (bundle hash)**. Encerrando o artigo, os autores reforçam que o valor duradouro é o ambiente, não o leaderboard, recomendando aos times: (1) inspecionar no banco uma falha que terminou de forma limpa, (2) reproduzir uma tarefa via OpenEnv com seu próprio modelo e (3) sempre reportar e definir explicitamente sua métrica de repetição (melhor-de-k vs. todas-de-k e forma de cálculo).

### Princípio e Regra

- **Separe Erros Operacionais e Fixe Todo Artefato para Avaliações Verificáveis:** Grave falhas operacionais/de infraestrutura em um sidecar dedicado `errors.jsonl` (contabilizando explicitamente todo erro não resolvido), valide dependências não monitoradas fora do `/ready` e fixe commit do framework, tag do dataset e hash do pacote em toda avaliação canônica. *(Descartar silenciosamente timeouts de API infla pontuações, enquanto datasets sem versão fixada ou dependências de busca/modelo não verificadas tornam avaliações irreproduzíveis e sem credibilidade.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Adaptador OpenEnv retorna recompensa binária de aprovação/falha por episódio; projetado para avaliação, enquanto cenários separados fora do benchmark podem reutilizar a interface em treinamento por RL.
- Pré-requisitos: Linux e WSL, Python 3.11+, `uv`, Docker, tag fixada `thinkingbox-bench-v1.0` de `thinkingbox-data`, CLI `tb`, endpoints de modelo para agente/usuário simulado/juiz (um endpoint pode servir aos três inicialmente); imagem OpenEnv inicia apenas a API OpenEnv.
- Serviços e portas: Typesense `30.1` em `127.0.0.1:8108/health`; Session Proxy + servidores MCP via `tb mcp-start` em `127.0.0.1:7111/health` com `servers.yaml`; servidor OpenEnv em `127.0.0.1:8000` com `OPENENV_TB_CONFIG=thinkingbox.yaml`.
- Ressalva de readiness: `/ready` retorna 503 até dados, configuração e Session Proxy observáveis passarem, mas não consegue observar Typesense nem testar ao vivo todo endpoint de modelo.
- Pontuação: `example_usage.py` só reseta e lista ferramentas; use `thinkingbox-eval` com `--output results.jsonl --errors-output errors.jsonl --repeat 1 --message-timeout 1800` (tarefa exemplo `sandbox_external_retail_group1.py:test_case_ST002_001`).
- Higiene de avaliação: falhas operacionais vão para o sidecar `errors.jsonl` (resultado canônico precisa resolvê-las ou contabilizá-las explicitamente; autores contaram erros de sistema como tentativas malsucedidas); rodadas canônicas travadas em commit fixado do framework, release fixada de dados e bundle hash.
- Licenças: código ThinkingBox MIT, dados CDLA-Permissive-2.0, ambiente OpenEnv BSD-3-Clause; paper `arXiv:2608.19741`; 3 passos práticos: inspecionar falha limpa no banco, reproduzir 1 tarefa via OpenEnv, definir e reportar métrica de repetição (melhor-de-k vs todas-de-k).

**O que inferimos para engenharia:**
- Contabilizar entradas não resolvidas de `errors.jsonl` conservadoramente como falhas (em vez de removê-las silenciosamente do denominador) elimina viés de seleção em que endpoints instáveis ou sob rate limit parecem artificialmente precisos.
- Envolver a checagem pré-voo dos quatro serviços (saúde do Typesense + Session Proxy MCP + `/ready` do OpenEnv + sonda viva de 1 token no modelo) em um único script de CI evita desperdiçar campanhas de avaliação de várias horas.

*O script de pré-voo e avaliação reproduzível abaixo é uma criação original consolidando os comandos exatos de OpenEnv do artigo, checagens fora do `/ready` e contabilização de `errors.jsonl`.*

### Exemplo Prático (Exemplo Criado para Ensino): Script Pré-Voo Verificável de OpenEnv e Execução ThinkingBox com Checagem de Sidecar

- **Cenário:** Você quer reproduzir `test_case_ST002_001` (ou `test_case_ST003_006`) em 20 repetições no CI sem ser surpreendido por um contêiner Typesense fora do ar, endpoint de modelo inacessível ou timeouts operacionais silenciosos.
- **Implementação:** Verifique explicitamente as quatro dependências (Typesense `:8108/health`, proxy MCP `:7111/health`, OpenEnv `:8000/ready` e uma sonda viva no modelo), grave proveniência de git/tag/hash, rode `thinkingbox-eval` e barre o CI se `errors.jsonl` não estiver vazio sem tratamento explícito.

```text
#!/usr/bin/env bash
set -euo pipefail
# 1. Explicit preflight: /ready does NOT check Typesense or live model endpoints
curl -fsS http://127.0.0.1:8108/health >/dev/null  # Typesense 30.1
curl -fsS http://127.0.0.1:7111/health >/dev/null  # tb mcp-start Session Proxy
curl -fsS http://127.0.0.1:8000/ready  >/dev/null  # OpenEnv data/config/proxy
python3 scripts/probe_model_endpoints.py "$PWD/thinkingbox.yaml"

# 2. Record pinned provenance + run packaged thinkingbox-eval (not example_usage.py)
echo "- sandbox_external_retail_group1.py:test_case_ST003_006" > target_task.yaml
uv run --project envs/thinkingbox_env thinkingbox-eval \
  target_task.yaml \
  --config "$PWD/thinkingbox.yaml" \
  --output results.jsonl \
  --errors-output errors.jsonl \
  --repeat 20 --message-timeout 1800

# 3. Never silently mix/drop operational errors
if [[ -s errors.jsonl ]]; then
  echo "WARN: $(wc -l < errors.jsonl) operational errors recorded in errors.jsonl; rerun or count as failed trials."
  exit 2
fi
```

- **Resultado:** Garante que toda avaliação de 20 repetições comece sobre infraestrutura validada, gera proveniência fixada e verificável e impede falhas operacionais de distorcer silenciosamente as métricas de confiabilidade.

### Como Aplicar Passo a Passo

1. Fixe o commit exato do framework, a tag de release dos dados (ex.: `thinkingbox-bench-v1.0`) e o bundle hash em todo manifesto de avaliação.
2. Execute checagens explícitas de pré-voo em cada dependência externa — inclusive serviços que `/ready` não observa (Typesense e endpoints vivos de modelo).
3. Direcione erros de infraestrutura/API para um sidecar separado `errors.jsonl` e defina uma política clara: reexecutar até zerar erros ou contabilizar erros de sistema não resolvidos conservadoramente como falhas.
4. Comece com um único endpoint de modelo compartilhado entre agente, usuário simulado e juiz para validar o encanamento em uma tarefa antes de escalar para campanhas multimodelo de 20 repetições.

- **Onde usar:** Pipelines de avaliação em CI/CD, publicação reproduzível de benchmarks e validação de ambientes de recompensa RL para agentes com estado e ferramentas.
- **Quando evitar:** Não reutilize as próprias tarefas do benchmark de avaliação dentro de loops de treinamento por RL — mantenha o treinamento em cenários separados fora do benchmark para evitar contaminação.
- **Verificação:** Confirme que uma execução `--repeat 5` de tarefa única gera `results.jsonl` preenchido, zero descartes silenciosos em `errors.jsonl` e hashes de commit/tag/pacote registrados — e valide que parar o Typesense é barrado no pré-voo antes de iniciar.

### Trade-Offs

- **Contabilizar erros de infra não resolvidos como falhas vs. reexecutar `errors.jsonl` até zerar?** Reexecutar separa de forma limpa capacidade pura do modelo de quedas transitórias do provedor, enquanto contar erros não resolvidos como falhas impede seleção enviesada e reflete disponibilidade real — ambas as políticas são defensáveis desde que explicitamente declaradas e nunca descartadas em silêncio.
- **Um único endpoint compartilhado para agente/usuário/juiz vs. modelos dedicados distintos?** Um único endpoint minimiza atrito inicial para testar o stack OpenEnv, enquanto benchmarks comparativos de produção exigem modelos fixos e independentes de usuário simulado e juiz para avaliar todos os agentes na mesma régua.

### Erros Comuns e Anti-Padrões

- Presumir que HTTP 200 no `/ready` prova que o Typesense e todos os endpoints externos de LLM estão saudáveis.
- Rodar `example_usage.py` e confundir seu teste rápido de listagem de ferramentas com um episódio real avaliado.
- Filtrar silenciosamente tentativas com timeout ou HTTP 5xx do denominador, inflando artificialmente `pass@1` e `observed 20/20`.

### Conexões no Cérebro

- **[extends] ai-engineering** (ai-architecture-user-feedback): Operacionaliza os princípios de pipeline de avaliação e feedback do Cap. 10 de AIE com topologia concreta de serviços OpenEnv, ressalvas de readiness e higiene de sidecar `errors.jsonl`.
- **[confirms] pragmatic-programmer** (pragmatic-projects): Confirma a disciplina de automação e reprodutibilidade do Cap. 9 de PRAG: fixe toda dependência, automatize checagens pré-voo e torne resultados de teste verificáveis em vez de apenas afirmados.

---

## Diagramas e Modelos Visuais

### Figure 1 & Figure 5 (Inspected Visuals) — Loop de Sandbox Isolada do ThinkingBox, Julgamento Conjuntivo e Usos Downstream

- **O que mostra:** O Painel A ilustra o loop completo de execução e avaliação: Usuário Simulado e Agente LLM conversam via Orquestrador ThinkingBox (registrado pelo Trace Logger) enquanto chamadas de ferramenta atingem uma Sessão Isolada de Ferramentas (Ferramentas/APIs -> Backend com Estado -> Estado do Banco, resetado deterministicamente por execução). Um Extrator de Efeitos Colaterais deriva eventos estruturados `e`, e Juízes Executáveis avaliam Trace de Diálogo `ρ`, Estado Final do Banco `s_T` e Efeitos Colaterais `e` em um Veredito Binário `V(x, ρ) = ∏_i c_i(s_T, e, ρ)`. O Painel B mostra os três usos downstream alimentados pelo veredito: Avaliação de Benchmark (`pass@1`/`pass@k`), Análise de Falhas e Treinamento por RL (pronto para GRPO/DAPO).
- **Como ler:** Siga o fluxo de controle de cima para baixo à esquerda (Painel A) atravessando a fronteira de confiança do avaliador: diálogo e chamadas de ferramenta ocorrem em uma sessão isolada resetável, depois estado e efeitos colaterais convergem em juízes conjuntivos determinísticos gerando PASS/FAIL, que alimenta à direita os três loops de engenharia do Painel B.
- **Insight central:** Como cada tentativa roda em uma sandbox MCP resetada deterministicamente e avalia o estado terminal `s_T` mais efeitos colaterais `e` via produto conjuntivo estrito, exatamente o mesmo ambiente sustenta benchmarks honestos de confiabilidade, diagnóstico de falhas e pós-treinamento por RL.

```text
PANEL A: THINKINGBOX SANDBOX                                          PANEL B: DOWNSTREAM USES
+------------------+    dialogue    +--------------------+   dialogue  +------------------+
| Simulated User   | <============> | ThinkingBox        | <=========> | LLM Agent        |
| (private context)|                | Orchestrator       |             | (plans & acts)   |
+------------------+                +---+------------+---+             +------------------+
                                        |            |
                         tool call      |            +---> [Trace Logger: full dialogue & actions]
                                        v                                        |
  +--- Isolated Tool Session (Deterministic Clean Reset Per Run) ---+            |
  | [Domain Tools/APIs] -> [Stateful Backend] -> [Database State]   |            |
  +---------------------------------------------------+-------------+            |
                                                      |   |                      |
                                        (s_T)         |   +-> [Side-Effect       |
                                        Final DB      |        Extractor] -> (e) |
                                        State         |                      |   |
                                                      v                      v   v
                                            +--------------------------------------+
                                            |          Executable Judges           |
                                            |  477 state-only | 30 + binary rubric |
                                            +------------------+-------------------+
                                                               |
                                                               v
                                            +--------------------------------------+   +--> 1) Benchmark Eval
                                            |     Task Verdict: PASS / FAIL        | --+       (pass@1 / pass@k)
                                            |  V(x, rho) = prod c_i(s_T, e, rho)   | --+--> 2) Failure Analysis
                                            +--------------------------------------+   +--> 3) Agent RL Training
  [Trust Boundary: golden state, assertions & credentials stay evaluator-side]                 (GRPO / DAPO reward)
```

### Figure 3 (Inspected Visual) — Descoberta (`pass@20`) vs. Consistência (`observed 20/20`) em 12 Modelos

- **O que mostra:** Um gráfico de dispersão 2D de 507 tarefas × 20 execuções com descoberta (`pass@20`, % resolvidas ao menos uma vez) no eixo X e consistência (`observed 20/20`, % resolvidas nas 20 tentativas) no eixo Y, destacando a cisão drástica entre modelos confiáveis no topo à esquerda (Claude Opus 5.5, Claude Opus 5, GPT-6 Astra em ~45%–48% de 20/20) e modelos de alta descoberta/baixa consistência na base à direita (liderados por Kimi-K3 com 93,89% em pass@20, mas 13,41% em 20/20).
- **Como ler:** Modelos mais à direita conseguem resolver uma amplitude maior de tarefas ao menos uma vez (bom para busca/retentativa verificável); modelos mais acima acertam de forma limpa em todas as repetições (obrigatório para escritas reais em produção). Acompanhe a seta diagonal entre Claude Opus 5 e Kimi-K3 para ver como amplitude e confiabilidade se invertem.
- **Insight central:** O Kimi-K3 resolve 75 tarefas a mais ao menos uma vez que o Claude Opus 5, mas o Opus 5 conclui com confiabilidade 173 tarefas a mais nas 20 tentativas — provando que `pass@20` é a coluna errada para agentes de produção que alteram registros.

```text
Observed 20/20 (%)  ^  [CONSISTENCY: solved in ALL 20 attempts]
               50%  |
               47.5%|            * Opus 5 (79.1%, 47.5%)   * Opus 5.5 (47.5%, 241 tasks)
               45.6%|  * GPT-6 Astra (45.6%, 231 tasks)        \
               40%  |                                           \
                    |           Kimi-K3 solves +75 tasks once    \
               30%  |           Opus 5 solves +173 dependably     \
               25.3%|                                              \   * GPT-5.4 (25.3%)
               20.1%|                                           * Sonnet 4.6 (20.1%)
               16.2%|                                    * GPT-5.6 Sol (16.2%)
               13.4%|                                                        \-> * Kimi-K3 (93.9%, 13.4%)
                8.7%|                              * GPT-5.2 (8.7%)    * Qwen3.8-27B (7.5%)
                ~3% | * GLM-5.1                  * DeepSeek-V4-Pro / Kimi-K2.6
                0%  +-------+-------+-------+-------+-------+-------+--->
                   70%     75%     80%     85%     90%     95%   pass@20 (%) [DISCOVERY]
  (12 of 18 models shown; 6 models below 33% pass@1 omitted for legibility)
```

## Como Quatro Lentes de Avaliação Julgam Agentes de IA com Estado (Evidência Empírica do ThinkingBox-Bench)

| Lente de Avaliação | O Que Mede | Ponto Cego Exposto pelo ThinkingBox | Vencedor / Mudança Empírica | Quando Usar |
| --- | --- | --- | --- | --- |
| Proxy de Trajetória e Tool Call | Schemas válidos, saída limpa, sem erro final de ferramenta, prosa convincente | Perde 67,24% das falhas (77,61% campos errados, 43,30% efeitos extras, 25,36% efeitos ausentes) | Falha no `ST003_006` (9 chamadas limpas, ticket fechado como `solved` em vez de `hold`) | Apenas para depurar ergonomia do trace — nunca como critério de aprovação |
| Tentativa Única `pass@1` (+ Custo/Acerto) | Taxa média de acerto no banco em rodada única e custo por acerto isolado | Esconde colapso sob repetição (modelos caem para ~8% de retenção) e abismos de domínio (Opus 4.6: 68,62% varejo vs. 8,30% auto) | Opus 5.5 lidera acurácia (67,16%); GPT-5.6 Sol é mais barato por acerto (US$ 0,127) | Triagem inicial rápida e filtro direcional de eficiência em tentativa única |
| Descoberta Melhor-de-20 (`pass@20`) | Fração de tarefas resolvidas ao menos uma vez em 20 tentativas isoladas | Recompensa exploração errática de alta variância; pior coluna para escritas em produção | Kimi-K3 domina amplitude com 93,89% (476/507), mas só 13,41% (68/507) passam 20/20 | Busca offline de candidatos ou loops de retentativa com verificadores determinísticos |
| Observed 20/20 + Custo por Tarefa Confiável | Tarefas literais sem suavização que passam nas 20 rodadas limpas e custo total por tarefa confiável | Exige orçamento 20× de avaliação e isolamento rigoroso com reset limpo + `errors.jsonl` | Fronteira não dominada: GPT-5.4 (US$ 6,80, 128), GPT-6 Astra (US$ 7,45, 231, 78% ret.), Opus 5.5 (US$ 7,80, 241); GPT-5.6 Sol cai para US$ 9,76 | Seleção de modelo em produção e aprovação de SLA para agentes que alteram registros reais |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#evaluate-ai-systems** (2026-10-03): Atualiza o Cap. 4 de AIE com prova empírica em larga escala de out/2026 (121.680 execuções em 12 modelos, 507 tarefas com estado × 20 rodadas) de que proxies de trajetória e LLM-judge perdem 67,24% das falhas; avaliações de agentes em produção exigem checagens determinísticas de estado terminal/efeitos colaterais, consistência `observed k/k` literal sem suavização e custo por tarefa confiável.
- **[UPDATES] ai-engineering#rag-and-agents** (2026-10-03): Atualiza o Cap. 6 de AIE sobre uso de ferramentas por agentes mostrando que 79,9% das falhas de agentes com estado se originam no manuseio de ferramentas (erros de ferramenta, pré-condições falhas, buscas vazias) e não em raciocínio puro — elevando superfícies mínimas de ferramentas, classificação tipada de erros, verificação de estado pré-commit e aprovação humana em escritas difíceis de reverter a alavancas centrais de design.
- **[CONFIRMS] arch-hard-parts#data-ownership-distributed-transactions** (2026-10-03): Confirma o princípio de autoridade de dados do Cap. 9 de SAHP em arquiteturas agênticas: mensagens transitórias de agentes e logs de chamadas de ferramenta são alegações não confiáveis — apenas o estado autoritativo do banco e os efeitos colaterais extraídos confirmam a correção do fluxo, e mutações difíceis de reverter exigem compensação explícita ou aprovação humana.
- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-10-03): Confirma a Paranoia Pragmática do Cap. 4 de PRAG sob agentes LLM probabilísticos: nunca confie em conclusão autorreportada ('Como sua solicitação foi resolvida...'); verifique deterministicamente toda pós-condição terminal e invariante de efeito colateral antes de efetivar o estado.
