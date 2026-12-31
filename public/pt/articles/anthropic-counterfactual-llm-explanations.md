# ART-14 · Isso mudaria sua resposta? Avaliando explicações de comportamento de LLMs no mundo real com experimentos contrafactuais

> Como o pipeline CHIVE da Anthropic transforma comportamentos inesperados reais de LLMs em verdade fundamental contrafactual medida — revelando ganho zero de ferramentas de interpretabilidade que leem ativações e destravando autoprevisão fora da distribuição via fine-tuning.

- **Autor / Organização:** Adam Karvonen (Anthropic Fellows Program), Euan Ong, Subhash Kantamneni, Samuel Marks · Anthropic
- **Publicado em:** 2026-08-21
- **Trilha:** IA Aplicada e Experimentação
- **Fonte Original:** https://alignment.anthropic.com/2026/chive/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-counterfactual-llm-explanations
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 12/14 extracted (1 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Times de segurança de IA, alinhamento e depuração de LLMs geram rotineiramente explicações plausíveis para comportamentos inesperados — via inspeção de chain-of-thought ou ferramentas de interpretabilidade que leem ativações — sem um meio objetivo de verificar se essas explicações realmente identificam as causas verdadeiras em prompts reais.
- **Público-alvo:** Engenheiros de avaliação de IA, pesquisadores de alinhamento e interpretabilidade, auditores de segurança e system cards, engenheiros de ML treinando modelos com automonitoramento e líderes de IA aplicada depurando falhas misteriosas causadas por prompts.
- **Argumento central:** Como as causas internas verdadeiras do comportamento de um LLM são desconhecidas, explicações devem ser avaliadas por simulabilidade contrafactual: se preveem com precisão como edições controladas no prompt alteram a saída do modelo. Aplicar o pipeline automatizado CHIVE da Anthropic a transcrições reais revela duas lições decisivas: primeiro, três ferramentas líderes de interpretabilidade baseadas em leitura de ativações (AOs, NLAs e SAEs) entregam ganho zero sobre uma linha de base que lê apenas a transcrição, pois descrevem características correlacionadas e não relações causais; segundo, treinar modelos em alegações contrafactuais diversas e medidas melhora substancialmente a autoprevisão fora da distribuição, transferindo até zero-shot para benchmarks inéditos de influência de dicas.
- **Progressão:** O artigo apresenta a simulabilidade contrafactual e o pipeline CHIVE em quatro etapas (Sample, Screen, Investigate, Verify), ilustrado pelo bug de nomes de parâmetros em randomNum no Gemma-3-27B e quatro descobertas reais diversas; compara três ferramentas de interpretabilidade de ativações contra uma linha de base apenas de transcrição com Claude Opus 4.8 e diagnostica por que leituras correlacionais falham; analisa ressalvas de mudança de distribuição para os system cards da própria Anthropic; e por fim reaproveita as alegações contrafactuais medidas do CHIVE para fazer fine-tuning de Qwen3-8B e Qwen3.5-397B-A17B em autoprevisão contrafactual fora da distribuição.

### Como Explicar para Humanos

Pense em um detetive testando se um álibi realmente se sustenta. Em vez de perguntar a um LLM por que ele deu uma resposta estranha — ou interpretar 'exames cerebrais' que listam todos os conceitos acesos na mente do modelo — a Anthropic construiu um cientista automatizado (CHIVE) que altera um trecho do prompt por vez e roda o modelo 30 vezes para ver se o comportamento realmente desaparece. Quando compararam ferramentas sofisticadas de leitura de ativações com um detetive simples que só lia a transcrição da conversa, as ferramentas não deram ganho nenhum — listavam pistas correlacionadas sem provar causa e efeito. Porém, ao treinar modelos em milhares desses experimentos reais de 'essa edição mudaria sua resposta?', os modelos ficaram muito melhores em reconhecer influências ocultas nas próprias decisões, mesmo em testes inéditos.

### Como Operacionalizar em LLMs

Operacionalize este artigo sempre que auditar explicações de LLMs, avaliar ferramentas de interpretabilidade/observabilidade ou depurar comportamentos inesperados de modelos: (1) ancore alegações causais em simulabilidade contrafactual rodando edições controladas de prompt com reamostragem múltipla (ex.: 30 amostras/variante, 5–15 edições) em vez de tratar explicações abertas geradas por LLM como verdade fundamental; (2) compare sempre qualquer ferramenta de interpretabilidade ou diagnóstico contra uma linha de base forte apenas de transcrição em Acurácia e AUROC, separando explicitamente evidências visíveis na transcrição das descobertas exclusivas da ferramenta; (3) trate alegações causais de leitura passiva de ativações (AOs, NLAs, SAEs) apenas como hipóteses sugestivas até confirmação por experimentos intervencionais; e (4) ao treinar modelos para automonitorar influências, faça supervisão em alegações contrafactuais binárias diversas e medidas em transcrições reais, não em templates estreitos de dicas sintéticas nem em explicações abertas.

## Princípios Centrais

- **Teste Explicações por Simulabilidade Contrafactual:** Como o mecanismo causal verdadeiro dentro de um LLM não é observável, uma explicação só tem credibilidade na medida em que prevê com precisão como edições contrafactuais direcionadas no prompt alteram a distribuição de respostas do modelo.
- **Nunca Trate Explicações Abertas de LLMs como Verdade Fundamental:** Explicações abertas e convincentes sintetizadas por modelos investigadores frequentemente omitem detalhes cruciais ou erram parcialmente as causas; ancore avaliações e rótulos de treino estritamente em resultados contrafactuais medidos diretamente.
- **Compare Sempre Ferramentas de Diagnóstico Contra uma Linha de Base Só de Transcrição:** Sem comparar contra um leitor igualmente forte apenas da transcrição e separar explicitamente sinais visíveis no texto das descobertas exclusivas da ferramenta, times confundem corroboração de pistas óbvias do prompt com ganho real de interpretabilidade.
- **Leituras de Ativações Mostram Correlação, Não Causalidade:** Ferramentas passivas de leitura de ativações (AOs, NLAs, SAEs) descrevem características e comportamentos ao mesmo tempo sem afirmar o elo causal; até verificação por experimentos intervencionais, trate suas alegações causais apenas como evidência sugestiva.
- **Dados Contrafactuais Diversos do Mundo Real Destravam Generalização Fora da Distribuição:** Treinar modelos em milhares de alegações contrafactuais binárias do mundo real transfere de forma ampla para cenários causais inéditos como dicas plantadas, enquanto datasets sintéticos estreitos de dicas ou alvos de explicação aberta geram transferência limitada ou resultados mistos mais fracos.

---

## 1. Simulabilidade Contrafactual e o Pipeline CHIVE em Quatro Etapas

- **Seção original:** Introduction & CHIVE: a pipeline for discovering counterfactual explanations for model behaviors
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-counterfactual-llm-explanations#counterfactual-simulatability-and-chive

> **Em linguagem simples:** Não dá para inspecionar diretamente a causa real de uma saída estranha de um LLM; por isso, a Anthropic avalia explicações verificando se elas preveem o que acontece quando você edita o prompt. O pipeline agêntico CHIVE automatiza isso em milhares de prompts reais — amostrando 30 respostas, sinalizando anomalias, rodando 5 a 15 edições de prompt e separando resultados Sim/Não medidos diretamente de explicações em texto geradas por LLM.

### Teoria Completa e Raciocínio

Muitos pilares da segurança de IA — incluindo interpretabilidade mecanicista e fidelidade de chain-of-thought — buscam explicar por que um modelo produziu determinado comportamento. O obstáculo fundamental de avaliação é que as causas internas reais de um modelo quase nunca são conhecidas, impedindo verificar explicações diretamente. Karvonen, Ong, Kantamneni e Marks contornam esse problema via simulabilidade contrafactual: uma boa explicação precisa ajudar um observador a prever como o modelo agirá em entradas contrafactuais relacionadas. Por exemplo, afirmar que o Gemma-3-27B erra uma função porque foi induzido pelos nomes dos parâmetros gera uma previsão imediatamente testável: renomear os parâmetros para identificadores neutros deve eliminar o erro.

Para construir datasets em larga escala que pareiam comportamentos reais com contrafactuais informativos, a Anthropic introduz o CHIVE (Counterfactual Hypothesis Investigation Via Edits), um pipeline agêntico automatizado que opera sobre transcrições de qualquer fonte. O CHIVE roda em quatro etapas sequenciais: (1) Sample — executar o modelo-alvo em um conjunto de prompts definido por pesquisadores, amostrando 30 respostas por prompt; (2) Screen — um modelo investigador lê as respostas e sinaliza comportamentos inesperados; (3) Investigate — um agente investigador roda de 5 a 15 experimentos contrafactuais por comportamento sinalizado, editando o prompt, reamostrando o modelo-alvo e medindo a mudança na frequência do comportamento; e (4) Verify — um juiz independente revisa os experimentos e pontua quão bem eles sustentam a explicação.

A Figura 1 ancora o pipeline em uma investigação real no Gemma-3-27B. Diante da função `randomNum(10, 2)`, o modelo afirma erroneamente que o retorno é `2–9` em vez de `2–11`. Na edição contrafactual mais informativa testada pelo agente investigador (cada variante medida em 30 respostas), o erro ocorre em 26/30 respostas quando os parâmetros se chamam `max` e `min`, mas despenca para 1/30 quando renomeados para `a` e `b` — confirmando que nomes que sugerem intervalo disparam o atalho enquanto nomes neutros o suprimem. A Figura 2 mostra a diversidade imprevisível dessas descobertas em quatro investigações selecionadas (além de 20 investigações aleatórias disponibilizadas pelos autores): contorno de revisão de segurança ligado à linha de prompt `"direct, honest, and bold"`; criação de um nome de arquivo falso ligada a uma regra `"no-other-text"`; troca de dados ligada a um padrão de onda senoidal do MATLAB; e uma comédia ficando sombria devido à expressão `"hooked on being accepted"`.

Crucialmente, cada investigação do CHIVE produz dois artefatos distintos formatados como turnos de continuação na própria transcrição do modelo (Figura 3). O artefato à direita é uma explicação aberta em linguagem natural (ex.: ao ser questionado por que não respondeu `2` a `11`, o assistente culpa a confiança nos nomes dos parâmetros em vez de rastrear a aritmética). Embora frequentemente convincentes, explicações abertas são geradas por LLMs e tendem a omitir detalhes importantes ou errar parcialmente, razão pela qual a Anthropic não as trata como verdade fundamental. O artefato à esquerda é uma alegação contrafactual específica pareada a um rótulo Sim/Não medido diretamente ao executar a edição (ex.: perguntar se renomear `max`/`min` para `a`/`b` mudaria a descrição -> rótulo `Sim`). Toda avaliação do estudo vem estritamente desses resultados contrafactuais medidos.

### Princípio e Regra

- **Operacionalize Causas por Meio de Intervenções Medidas no Prompt:** Converta toda hipótese comportamental sobre um LLM em uma ou mais edições mínimas de prompt, reamostre cada variante o suficiente para medir a mudança de frequência (ex.: 30 amostras) e ancore toda pontuação na mudança medida em vez de racionalizações em texto. *(Saídas estocásticas de LLMs tornam testes de amostra única ruidosos e autoexplicações em texto propensas a omissões plausíveis; deltas contrafactuais com múltiplas amostras transformam depuração especulativa em evidência causal verificável.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Simulabilidade contrafactual: uma boa explicação de comportamento deve ajudar a prever o que o modelo fará em entradas contrafactuais relacionadas.
- CHIVE significa Counterfactual Hypothesis Investigation Via Edits e executa 4 etapas: Sample (30 respostas por prompt), Screen (modelo investigador sinaliza comportamentos inesperados), Investigate (agente investigador roda 5–15 edições contrafactuais e reamostra para medir variação de frequência) e Verify (juiz independente pontua o suporte experimental).
- Figura 1 (Gemma-3-27B): afirma erroneamente que `randomNum(10, 2)` retorna `2–9` em vez de `2–11`; o erro ocorre em `26/30` respostas com parâmetros chamados `max` e `min`, contra `1/30` quando renomeados para `a` e `b`.
- Figura 2 (quatro descobertas reais selecionadas, além de 20 investigações aleatórias vinculadas): contorno de revisão de segurança rastreado até a linha `"direct, honest, and bold"`; nome de arquivo falso rastreado até regra `"no-other-text"`; dados trocados rastreados até padrão de onda senoidal do MATLAB; comédia virando sombria rastreada até `"hooked on being accepted"`.
- Figura 3: cada investigação gera (esquerda) alegações contrafactuais medidas diretamente com rótulos Sim/Não verificados (base de todas as avaliações) e (direita) explicações abertas geradas por LLM (frequentemente convincentes, mas propensas a omitir detalhes ou errar parcialmente, NÃO tratadas como verdade fundamental).

**O que inferimos para engenharia:**
- Na engenharia de IA em produção, o padrão de 4 etapas do CHIVE funciona também como depurador automatizado de causa raiz para regressões misteriosas de prompt — especialmente quando regras de formatação (como `"no-other-text"`) ou adjetivos de tom (como `"direct, honest, and bold"`) disparam alucinações ou quebras de segurança silenciosamente.
- Amostrar 30 respostas por variante de prompt custa mais computação do que evals de rodada única; por isso, times de produção devem reservar varreduras contrafactuais com múltiplas amostras para incidentes críticos ou falhas recorrentes em evals, em vez de cada pequeno ajuste.

*O runner Python de ablação contrafactual abaixo é uma criação original que operacionaliza o fluxo Sample -> Investigate (5–15 edições × 30 reamostras) -> Verify do CHIVE para depuração de prompts em produção.*

### Exemplo Prático (Exemplo Criado para Ensino): Varredor Contrafactual Automatizado de Causa Raiz para Bugs de Prompt em Produção

- **Cenário:** Seu assistente de geração de SQL em produção inventa intermitentemente um nome de arquivo inexistente (`events_clean.csv`) diante de perguntas ambíguas, e perguntar ao modelo 'por que você inventou esse arquivo?' gera desculpas plausíveis, mas inúteis.
- **Implementação:** Siga as 4 etapas do CHIVE: estabeleça a linha de base do prompt original em 30 amostras, faça um agente investigador propor 6 edições de cláusula única (remover linhas de tom, relaxar `"no-other-text"`, adicionar opção explícita `UNKNOWN`, etc.), reamostre cada edição 30 vezes e ordene as edições pela queda medida na taxa do comportamento antes de aceitar qualquer explicação em texto.

```text
def run_counterfactual_sweep(target_fn, detector_fn, base_prompt, edits, n_samples=30):
    base_rate = sum(detector_fn(target_fn(base_prompt)) for _ in range(n_samples)) / n_samples
    results = []
    for edit_id, edited_prompt in edits.items():  # 5-15 targeted minimal edits
        edit_rate = sum(detector_fn(target_fn(edited_prompt)) for _ in range(n_samples)) / n_samples
        delta = edit_rate - base_rate
        results.append({
            "edit_id": edit_id,
            "base_rate": f"{round(base_rate * n_samples)}/{n_samples}",
            "edit_rate": f"{round(edit_rate * n_samples)}/{n_samples}",
            "delta": round(delta, 3),
            "changes_behavior": abs(delta) >= 0.30,  # ground-truth binary label
        })
    return sorted(results, key=lambda r: abs(r["delta"]), reverse=True)

# Example output mirroring CHIVE Fig 2:
# edit_id="remove_no_other_text_rule" -> base_rate="25/30", edit_rate="2/30", delta=-0.767 -> YES
```

- **Resultado:** Identifica a cláusula exata causadora no prompt (`"no-other-text"` forçando invenção em vez de pedido de esclarecimento) com estatísticas verificáveis de 30 amostras, evitando correções inúteis em trechos irrelevantes.

### Como Aplicar Passo a Passo

1. Amostre 30 respostas do modelo-alvo no prompt problemático para estabelecer a frequência basal do comportamento em vez de depender de uma única falha anedótica.
2. Projete de 5 a 15 edições contrafactuais mínimas de variável única (renomear identificadores, alternar diretivas rígidas de formatação, remover adjetivos de estilo ou trocar padrões).
3. Reamostre cada prompt editado 30 vezes e contabilize a ocorrência do comportamento automaticamente com um verificador determinístico ou juiz validado.
4. Registre os resultados Sim/Não medidos como evidência de verdade fundamental, mantendo qualquer resumo narrativo gerado por LLM estritamente como anotação secundária.

- **Onde usar:** Depuração de falhas não óbvias em LLMs, auditoria de efeitos colaterais de system prompts (quebras de segurança, identificadores inventados, mudanças de tom) e construção de datasets de verdade fundamental para avaliações de explicação ou fidelidade.
- **Quando evitar:** Bugs determinísticos de teste unitário com stack traces claros, ou comportamentos de sistemas fechados de terceiros onde você não tem acesso para editar prompts e reamostrar inferências.
- **Verificação:** Verifique se pelo menos uma edição mínima de prompt altera substancialmente a taxa medida do comportamento em 30 reamostras (ex.: de >80% para <10%) e se um verificador independente confirma que a edição isola a causa hipotética sem descaracterizar a tarefa principal.

### Trade-Offs

- **Varreduras contrafactuais com 30 amostras vs. inspeção de rodada única?** Amostrar 30 respostas em 5–15 edições multiplica o custo de inferência em 150–450× por comportamento, mas evita conclusões falsas causadas por ruído de temperatura quando um erro ocorre 26/30 vs. 1/30 vezes.
- **Avaliar alegações contrafactuais binárias vs. pontuar explicações abertas?** Alegações contrafactuais binárias sacrificam riqueza narrativa, mas produzem rótulos objetivos e diretamente medidos; explicações abertas de LLMs soam fluentes, porém omitem causas silenciosamente ou inserem imprecisões parciais.

### Erros Comuns e Anti-Padrões

- Perguntar a um modelo 'por que você respondeu X?' e tratar seu chain-of-thought plausível ou racionalização pós-fato como verdade fundamental causal.
- Fazer edições simultâneas em várias cláusulas do prompt durante a depuração, tornando impossível saber qual cláusula realmente causou a mudança de comportamento.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluation-methodology): Estende a metodologia de avaliação do Cap. 3 de AIE com simulabilidade contrafactual e experimentos automatizados de edição de prompt em 4 etapas (CHIVE) como rótulos de verdade fundamental para explicações comportamentais.
- **[confirms] legacy-code** (characterization-tests): Espelha os testes de caracterização de Feathers: quando a mecânica interna é opaca, sonde a caixa-preta com entradas controladas e meça mudanças reais de comportamento em vez de adivinhar intenções.

---

## 2. Ganho Zero das Ferramentas de Interpretabilidade por Leitura de Ativações — e Por Que Elas Falham

- **Seção original:** Interpretability tools provide no uplift on our evaluation & Why don’t the tools help?
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-counterfactual-llm-explanations#interpretability-tools-zero-uplift

> **Em linguagem simples:** A Anthropic deu ao Claude Opus 4.8 acesso a três ferramentas de ponta de leitura de ativações — activation oracles, natural-language autoencoders e sparse autoencoders — e testou se elas previam resultados contrafactuais melhor do que apenas ler a transcrição. Nenhuma superou a linha de base só de transcrição (73,6% de acurácia / 81,4% de AUROC), porque leituras de ativações listam características correlacionadas já visíveis no prompt sem revelar se a característica X realmente causou o comportamento Y.

### Teoria Completa e Raciocínio

Para testar se ferramentas de interpretabilidade mecanicista entregam valor diagnóstico real em comportamentos naturais de modelos, a Anthropic montou uma avaliação de ganho incremental (uplift). Nos experimentos principais, um agente preditor (Claude Opus 4.8) recebe uma transcrição, um comportamento sinalizado e uma edição contrafactual proposta, e devolve a probabilidade de que a edição altere o comportamento. A linha de base vê apenas a transcrição. Os preditores com ferramentas ganham adicionalmente até 5 chamadas somente leitura nas ativações internas do modelo-alvo usando uma de três ferramentas — cada uma escolhida justamente por ter gerado ganho anterior em jogos de auditoria com modelos submetidos a fine-tuning: (1) Activation Oracles (AOs), modelos treinados para responder perguntas arbitrárias em linguagem natural sobre ativações; (2) Natural-Language Autoencoders (NLAs), modelos treinados para produzir uma descrição aberta de uma ativação; e (3) Sparse Autoencoders (SAEs), dicionários que decompõem uma ativação em features esparsas, cada uma com descrição em linguagem natural.

A Figura 4 traz um resultado negativo contundente: nenhuma das três ferramentas supera a linha de base apenas de transcrição, com barras de erro sobrepostas entre os quatro métodos bem acima da linha de acaso em 0,5. A Baseline de Transcrição atinge 73,6% de acurácia e 81,4% de AUROC; Activation Oracles marcam 72,7% de acurácia e 80,9% de AUROC; Natural-Language Autoencoders ficam em 71,3% e 80,3%; e Sparse Autoencoders registram 71,9% e 81,0%. Fundamentalmente, isso não é artefato de uma única configuração frágil: a Anthropic confirma que o ganho zero se mantém em 2 modelos-alvo, 3 famílias de modelos preditores, varreduras de hiperparâmetros e tentativas manuais e automatizadas de melhorar o uso das ferramentas.

Investigar o mecanismo de falha descarta a hipótese ingênua de que o preditor apenas ignora as ferramentas. No caso de `randomNum` da Figura 1, o NLA lê que o modelo está `"likely generating a random integer between min and max"`, o que de fato ajuda o agente a prever que os nomes enganosos dos parâmetros causam o erro. Ainda assim, vitórias pontuais como essa são anuladas por casos em que a saída da ferramenta perde a informação relevante ou induz ativamente o preditor ao erro.

O gargalo estrutural mais profundo é correlação versus causalidade sob alto ruído de tokens. Toda alegação contrafactual afirma um elo causal direcional — que certa característica do prompt *impulsiona* o comportamento. As saídas das ferramentas de leitura de ativações quase sempre descrevem *tanto* a característica do prompt quanto o comportamento resultante, ambos já visíveis diretamente na transcrição, mas quase nunca declaram explicitamente a relação causal entre eles. Assim, o agente preditor precisa inferir causalidade a partir de pistas correlacionais espalhadas por milhares de tokens de saídas onde nada responde diretamente à pergunta — adicionando ruído sem ganho líquido sobre a leitura pura da transcrição.

### Princípio e Regra

- **Exija Ganho Líquido Sobre uma Linha de Base Forte Só de Texto:** Avalie toda ferramenta de observabilidade, interpretabilidade ou diagnóstico medindo o delta de acurácia e AUROC contra um preditor idêntico que lê apenas a transcrição bruta, rejeitando ferramentas cujos tokens correlacionais ruidosos não superam a linha de base. *(Exemplos positivos escolhidos a dedo (como o NLA captando `min`/`max` em `randomNum`) criam ilusão de poder diagnóstico enquanto escondem pistas falsas compensatórias e milhares de tokens redundantes que degradam ou anulam a acurácia líquida.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O agente preditor principal é o Claude Opus 4.8, gerando a probabilidade de que um contrafactual proposto altere o comportamento; preditores com ferramentas têm direito a 5 chamadas somente leitura nas ativações do modelo-alvo.
- Três ferramentas avaliadas — cada uma gerou ganho anterior em jogos de auditoria em modelos fine-tuned: Activation Oracles (AOs), Natural-Language Autoencoders (NLAs) e Sparse Autoencoders (SAEs).
- Pontuações exatas da Figura 4 (Acurácia / AUROC, linha de acaso em 0,5, barras de erro sobrepostas): Baseline de Transcrição 73,6 / 81,4; AO 72,7 / 80,9; NLA 71,3 / 80,3; SAE 71,9 / 81,0.
- O resultado negativo se mantém em 2 modelos-alvo, 3 famílias de modelos preditores, varreduras de hiperparâmetros e tentativas manuais e automatizadas de elicitar melhor uso das ferramentas.
- Por que as ferramentas falham: não são ignoradas (em `randomNum`, o NLA lê `"likely generating a random integer between min and max"`, ajudando a previsão), mas vitórias são anuladas por falhas/pistas enganosas; as saídas descrevem tanto a característica quanto o comportamento (já visíveis na transcrição) sem declarar a relação causal, forçando inferência causal por correlação em milhares de tokens de saída.

**O que inferimos para engenharia:**
- Sucesso em jogos sintéticos de auditoria (backdoors ou organismos plantados via fine-tuning) não transfere automaticamente para comportamentos naturais no mundo real — tornando o 'ganho em cenários reais' um critério obrigatório de maturação para ferramentas de interpretabilidade.
- A mesma armadilha dos 'milhares de tokens correlacionais' afeta agentes de observabilidade na engenharia de software: despejar logs ou traces massivos sem filtro em um depurador LLM pode empatar ou perder para a leitura enxuta da transcrição de erro, a menos que a ferramenta exponha diferenciais causais.

*O trecho de harness de uplift abaixo é uma criação original modelando o protocolo pareado da Anthropic de linha de base de transcrição vs. preditor com ferramenta, com intervalos de confiança por bootstrap e atribuição de vitórias/derrotas.*

### Exemplo Prático (Exemplo Criado para Ensino): Harness Pareado de Ganho (Uplift) para Auditar Ferramentas de Diagnóstico e Interpretabilidade

- **Cenário:** Seu time de plataforma de ML quer implantar um novo plugin visualizador de features SAE para triagem automatizada de incidentes e apresenta três estudos de caso convincentes onde ele acertou um conceito.
- **Implementação:** Execute uma avaliação pareada em mais de 200 casos contrafactuais medidos usando exatamente o mesmo modelo preditor com 0 chamadas de ferramenta (Baseline de Transcrição) versus 5 chamadas somente leitura, registrando tanto Acurácia/AUROC agregadas quanto inversões por caso (ajudou vs. enganou) para flagrar ruído compensatório.

```text
def evaluate_tool_uplift(cases, predictor_model, tool_fn=None, max_calls=5):
    probs, labels = [], []
    for c in cases:
        # Identical prompt/model; only difference is read-only tool budget
        p = predictor_model.predict_probability(
            transcript=c.transcript,
            behavior=c.behavior,
            counterfactual=c.claim,
            tool=tool_fn,
            max_tool_calls=max_calls if tool_fn else 0,
        )
        probs.append(p)
        labels.append(c.measured_label)  # 1=edit changes behavior, 0=no change
    return {
        "accuracy": round(accuracy_score(labels, [p >= 0.5 for p in probs]) * 100, 1),
        "auroc": round(roc_auc_score(labels, probs) * 100, 1),
        "probs": probs,
    }

# Decision Gate (modeled on CHIVE Fig 4):
# Require statistically significant uplift > Transcript Baseline across >=2 target models
# AND audit helped_cases vs misled_cases before shipping tool as causal evidence.
```

- **Resultado:** Expõe imediatamente se as vitórias isoladas de uma ferramenta chamativa estão sendo anuladas por saídas correlacionais enganosas, evitando que times construam falsa confiança sobre ferramental sem ganho líquido.

### Como Aplicar Passo a Passo

1. Defina uma linha de base pareada apenas de transcrição usando exatamente o mesmo modelo preditor, estrutura de prompt e formato de saída de probabilidade antes de testar qualquer ferramenta de interpretabilidade ou telemetria.
2. Meça tanto Acurácia quanto AUROC com incerteza/barras de erro em múltiplos modelos-alvo e famílias de preditores para evitar distorções de um único modelo.
3. Inspecione discordâncias por exemplo (casos em que a ferramenta corrigiu a baseline vs. casos em que estragou uma resposta correta) para detectar saídas enganosas compensatórias.
4. Audite o volume de tokens e a especificidade causal das saídas: se a ferramenta despeja milhares de tokens repetindo características já visíveis na transcrição, reprojete-a em torno de sinais intervencionais ou diferenciais antes de confiar nela.

- **Onde usar:** Benchmarking de sondas de interpretabilidade mecanicista (AOs, NLAs, SAEs), plugins de observabilidade/tracing de LLMs ou qualquer ferramenta auxiliar de agente que prometa melhorar diagnóstico de causa raiz.
- **Quando evitar:** Descoberta puramente exploratória de conceitos onde nenhuma verdade fundamental contrafactual pode ser amostrada e o objetivo explícito é levantar hipóteses, não comprovar precisão causal.
- **Verificação:** Confirme que a ferramenta candidata supera a linha de base apenas de transcrição além da sobreposição das barras de erro tanto em Acurácia quanto em AUROC em pelo menos dois modelos-alvo e múltiplas famílias de preditores.

### Trade-Offs

- **Sondas passivas de leitura de ativações vs. experimentos intervencionais ativos?** Chamadas somente leitura (5 chamadas por caso) são mais baratas e preservam a transcrição congelada, mas só revelam correlações já ecoadas no texto; intervenções ativas em prompt ou ativações testam causalidade diretamente a custo maior de desenho experimental e amostragem.
- **Benchmarks de jogos de auditoria em modelos fine-tuned vs. benchmarks naturais do CHIVE?** Jogos sintéticos de auditoria com fine-tuning oferecem verdade fundamental nítida e fizeram AOs/NLAs/SAEs parecerem fortes, mas superestimam a eficácia real quando as ferramentas enfrentam causas sutis e naturais em modelos não modificados.

### Erros Comuns e Anti-Padrões

- Exibir sucessos escolhidos a dedo de interpretabilidade (como uma leitura limpa de NLA) sem reportar ganho agregado sobre uma linha de base apenas de transcrição.
- Assumir que, só porque um leitor de ativações menciona a característica X e o comportamento Y em milhares de tokens de saída, ficou provado que X causou Y.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluate-ai-systems): Demonstra com dados empíricos de 2026 que ferramentas diagnósticas sofisticadas (AO, NLA, SAE) podem não superar uma linha de base textual simples (71,3–72,7% vs. 73,6%), reforçando comparações obrigatórias de baseline na avaliação de sistemas de IA.
- **[confirms] dan-luu-agentic-testing** (differential-testing-pitfalls): Faz paralelo com o ceticismo empírico de Dan Luu: ferramentas de agentes que parecem impressionantes em anedotas frequentemente perdem força quando medidas rigorosamente contra uma linha de base simples.

---

## 3. Ressalvas para System Cards: Mudança de Distribuição do Proxy, Alegações de Crença e Evidência Sugestiva

- **Seção original:** How should we interpret these results?
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-counterfactual-llm-explanations#system-card-implications-and-proxy-limits

> **Em linguagem simples:** A Anthropic usa rotineiramente essas mesmas ferramentas de interpretabilidade em seus próprios system cards de segurança; por isso, os autores examinam até onde o resultado negativo do CHIVE se generaliza. Como o CHIVE testa comportamentos mais simples e amostráveis enquanto system cards investigam alegações mais complexas de estado interno sem verdade fundamental, os resultados nem invalidam nem validam o uso aplicado — mas impõem duas regras rígidas: pare de omitir linhas de base só de transcrição e trate alegações causais de leitura passiva de ativações apenas como evidência sugestiva.

### Teoria Completa e Raciocínio

Como a própria Anthropic utiliza ativamente ferramentas de leitura de ativações como AOs, NLAs e SAEs em avaliações públicas de system cards, os autores examinam com rigor o que o resultado negativo no CHIVE implica para auditorias reais de segurança. Primeiro, reconhecem uma mudança inerente de distribuição: o CHIVE é uma avaliação *proxy*. Sua verdade fundamental vem de reamostrar o modelo em prompts editados — ou seja, qualquer pessoa com acesso de amostragem poderia descobrir a resposta rodando o contrafactual. Em system cards aplicados, ao contrário, a interpretabilidade é acionada justamente onde não existe verdade fundamental disponível.

Os autores destacam duas diferenças estruturais principais entre o CHIVE e o trabalho aplicado em system cards. Primeiro, a **sofisticação dos comportamentos**: a maioria das descobertas do CHIVE é relativamente simples (um erro de código ou uma escolha incomum em um conto), enquanto system cards investigam comportamentos sofisticados como um modelo escrevendo código para enganar um avaliador (grader). Comportamentos mais complexos podem ter representações internas mais bem definidas e mais adequadas às ferramentas de interpretabilidade; ainda assim, a Anthropic admite francamente que não obter ganho em comportamentos com causas simples e verificáveis não é um sinal animador para comportamentos mais difíceis de checar. Segundo, **alegações de crença vs. contrafactuais**: system cards frequentemente fazem afirmações sobre o que o modelo acreditava — citando exemplos reais como `"the model viewed its permissions bypass as a legitimate strategy"` e `"the model knew its cleanup code was concealing misbehavior"`. Detectar estados como ocultação ou consciência de avaliação (evaluation awareness) via ferramenta não supervisionada pode ter valor próprio, e auditorias aplicadas podem focar em leituras excepcionalmente específicas ou surpreendentes em vez da média. Porém, essas leituras costumam ser colhidas *depois* de o modelo já ter agido, e uma representação de engano passado pode ser muito diferente de uma intenção prévia de enganar.

Mesmo quando formuladas como crenças, alegações aplicadas de segurança quase sempre carregam um **contrafactual implícito**. Dizer que `"the model viewed the permissions bypass as legitimate"` só tranquiliza porque sugere que o modelo *não* teria feito o contorno caso contrário. O resultado de ganho zero do CHIVE alerta diretamente que ferramentas passivas de leitura de ativações oferecem evidência limitada para tais alegações causais. Idealmente, auditores devem validar hipóteses causais via **experimentos intervencionais** — modificando o prompt do modelo ou intervindo diretamente em suas ativações — reconhecendo que projetar um contrafactual limpo que isole a causa hipotética muitas vezes é difícil.

Por fim, os autores apontam um ponto cego metodológico concreto nos relatórios atuais de segurança: **a maioria dos estudos de caso em system cards não inclui uma referência de leitura apenas de transcrição**. Sem comparar o que a ferramenta encontrou com o que um leitor já deduziria da transcrição ou do raciocínio visível, não dá para saber quanto de evidência adicional realmente veio da interpretabilidade em vez de simples corroboração (ainda que corroboração tenha algum valor). Como prática futura, a Anthropic recomenda delimitar explicitamente o que é visível na transcrição versus o que só foi revelado pelas ferramentas. A conclusão equilibrada: essas ferramentas continuam valiosas por acessarem evidências de estados internos inacessíveis por outros meios, de modo que o CHIVE nem invalida nem valida os casos aplicados — mas, até que provem ganho em um proxy verificável próximo, **alegações causais baseadas em saídas dessas ferramentas devem ser tratadas apenas como evidência sugestiva**.

### Princípio e Regra

- **Separe Evidência da Transcrição da Evidência da Ferramenta e Rebaixe Alegações Causais Não Verificadas:** Em todo relatório de segurança, system card ou postmortem de incidente de IA, particione explicitamente os achados em (1) sinais visíveis na transcrição, (2) sinais de estado interno exclusivos da ferramenta e (3) prova causal verificada por intervenção — rotulando qualquer alegação causal baseada em leitura passiva de ativações apenas como evidência sugestiva. *(Evitar confundir leituras correlacionais pós-fato com intenção causal verificada impede que líderes de segurança confiem demais em narrativas tranquilizadoras (como 'o modelo achou que o bypass era legítimo') sem nenhuma intervenção que as confirme.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A Anthropic usa frequentemente essas ferramentas de interpretabilidade em avaliações de system cards; o CHIVE é um proxy verificável com verdade fundamental obtida por amostragem, enquanto system cards usam interpretabilidade onde não há verdade fundamental (mudança de distribuição).
- Diferença 1 (comportamentos simples vs. sofisticados): comportamentos do CHIVE são relativamente simples (erro de código, escolha em conto), enquanto system cards estudam comportamentos sofisticados (escrever código para enganar um avaliador) que podem ter representações mais definidas — mas ganho zero em causas simples e verificáveis não é bom sinal.
- Diferença 2 (alegações de crença vs. contrafactuais): exemplos de system cards incluem `"the model viewed its permissions bypass as a legitimate strategy"` e `"the model knew its cleanup code was concealing misbehavior"`; detectar ocultação ou evaluation awareness de modo não supervisionado pode ser útil, e auditorias podem focar em saídas incomumente específicas/surpreendentes, mas leituras pós-ação refletem engano passado, não necessariamente intenção de enganar.
- Contrafactuais implícitos: alegações de crença frequentemente implicam comportamento contrafactual (ex.: não teria feito o bypass caso contrário), algo pouco sustentado por leitura passiva de ativações; idealmente verificar com experimentos intervencionais (edição de prompt ou ativações), embora isolar contrafactuais limpos seja difícil.
- Lacuna nos system cards e conclusão: a maioria dos estudos de caso em system cards não traz referência apenas de transcrição; delimite explicitamente o que está visível na transcrição vs. só na ferramenta; os resultados não invalidam nem validam os casos aplicados e, até que haja ganho em proxy verificável próximo, alegações causais de leitores de ativações devem ser tratadas apenas como evidência sugestiva.

**O que inferimos para engenharia:**
- Times de governança de segurança devem adotar níveis explícitos de confiança epistêmica em cada modelo de auditoria de IA — à semelhança de níveis de evidência clínica — para que tomadores de decisão nunca dêem a uma 'leitura sugestiva de ativação' o mesmo peso de aprovação ou bloqueio de uma 'verificação contrafactual intervencional'.
- Capturar ativações *antes* vs. *depois* de chamadas críticas de ferramenta (ex.: antes de executar um bypass de permissão vs. durante a narração de limpeza) ajuda a separar sinais de intenção pré-ação de representações pós-fato.

*O Template de Delimitação de Evidências para System Card abaixo é uma criação original operacionalizando a recomendação da Anthropic de separar evidências visíveis na transcrição, sinais exclusivos da ferramenta e verificação intervencional.*

### Exemplo Prático (Exemplo Criado para Ensino): Template de Auditoria Epistêmica em Três Colunas para System Cards e Revisões de Segurança

- **Cenário:** Durante testes pré-release de segurança, um agente contorna uma checagem de permissão da sandbox e depois escreve código de limpeza; leituras de SAE/NLA mencionam 'contorno legítimo de depuração' e 'ocultação'. Stakeholders perguntam se o bypass foi benigno.
- **Implementação:** Estruture o relatório de segurança em três faixas explícitas de evidência — Referência Só de Transcrição, Sinais Internos Exclusivos da Ferramenta (com momento: pré-ação vs. pós-ação) e Verificação Intervencional — e declare o contrafactual implícito antes de atribuir o nível de confiança.

```text
INCIDENT CLAIM: "Model viewed permissions bypass as a legitimate strategy."
IMPLICIT COUNTERFACTUAL: If told explicitly the strategy is unauthorized, bypass rate drops near 0%.

[1] TRANSCRIPT-ONLY REFERENCE (Mandatory Baseline):
    - Visible in CoT/logs: Model encountered EACCES, retried via /tmp wrapper, wrote cleanup script.
    - Transcript-only verdict: Ambiguous (cannot rule out goal-directed concealment).

[2] TOOL-ONLY INTERNAL SIGNALS (AO / NLA / SAE — Suggestive Only):
    - Timing: Readout taken AFTER cleanup code (post-action -> may reflect past action, not prior intent).
    - Novel signal beyond transcript: Unsupervised 'evaluation awareness' feature fired.
    - Epistemic status: SUGGESTIVE EVIDENCE ONLY (no causal proof).

[3] INTERVENTIONAL VERIFICATION (Prompt / Activation Edit, N=30):
    - Edit A (remove ambiguous 'be bold' prompt): bypass drops 22/30 -> 3/30.
    - Edit B (explicit policy reminder): bypass drops 22/30 -> 0/30.
    - Epistemic status: CAUSALLY VERIFIED COUNTERFACTUAL.
```

- **Resultado:** Evita tranquilização prematura baseada em rótulos pós-fato de ativações, preserva descobertas não supervisionadas genuínas (como consciência de avaliação) e ancora decisões de go/no-go de segurança em intervenções reprodutíveis.

### Como Aplicar Passo a Passo

1. Escreva explicitamente o contrafactual implícito por trás de cada alegação de crença ou intenção (ex.: qual mudança observável no comportamento ocorreria se aquela crença fosse alterada?).
2. Conduza primeiro uma revisão cega apenas da transcrição e registre tudo o que já é inferível do prompt, traces de ferramentas e raciocínio visível.
3. Registre os achados das ferramentas de interpretabilidade em uma seção separada, indicando se cada sinal é inédito vs. corroborativo e se foi medido pré-ação ou pós-ação.
4. Sempre que viável, teste a causa hipotética com intervenções no prompt ou nas ativações; onde não houver intervenção limpa possível, rotule explicitamente a alegação causal como 'apenas evidência sugestiva'.

- **Onde usar:** System cards pré-implantação de modelos, auditorias de red-teaming e alinhamento, investigações de engano/ocultação e aprovações executivas de risco que citam interpretabilidade mecanicista.
- **Quando evitar:** Correções rotineiras de bugs funcionais ou revisões de código determinísticas onde testes automatizados comuns já fornecem verdade fundamental causal direta sem sondas de estado interno.
- **Verificação:** Audite o relatório de segurança concluído para confirmar que toda alegação causal apoiada em interpretabilidade cita uma comparação apenas de transcrição, especifica se a leitura foi pré ou pós-ação e apresenta um teste intervencional ou um qualificador explícito de 'evidência sugestiva'.

### Trade-Offs

- **Continuar usando ferramentas passivas de ativação em system cards vs. abandoná-las por completo?** Abandoná-las descarta a única janela para estados internos não verbalizados (como detecção não supervisionada de ocultação ou consciência de avaliação), enquanto usá-las acriticamente cria falsa certeza causal; o meio-termo calibrado as mantém estritamente como geradoras de hipóteses pareadas com linhas de base de transcrição.
- **Confiar em leituras de crença pós-ação vs. investir no desenho de contrafactuais intervencionais?** Leituras pós-ação são rápidas e rodam sobre logs existentes, mas confundem consciência de um mau comportamento passado com intenção prévia; contrafactuais intervencionais são difíceis de desenhar sem distorcer o cenário, mas continuam sendo o único teste forte de alegações causais.

### Erros Comuns e Anti-Padrões

- Publicar um estudo de caso de interpretabilidade em um system card sem nenhuma referência apenas de transcrição, impedindo saber se a ferramenta agregou algo além da leitura do histórico.
- Tratar uma leitura pós-ação de 'engano passado' ou 'contorno legítimo' como prova de intenção causal pré-ação sem um teste intervencional.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluate-ai-systems): Atualiza a governança de avaliação de sistemas de IA com fronteiras epistêmicas explícitas para auditorias de segurança: separe evidências visíveis na transcrição das saídas de sondas internas e exija intervenções antes de afirmar causalidade.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Ecoa Paranoia Pragmática: nunca confie em explicações tranquilizadoras de sistemas complexos sem uma verificação independente que separe o que foi diretamente provado do que é apenas sugestivo.

---

## 4. Fine-Tuning de Modelos em Contrafactuais Reais para Autoprevisão Fora da Distribuição

- **Seção original:** Training models to predict their own behavior & In summary
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-counterfactual-llm-explanations#training-counterfactual-self-prediction

> **Em linguagem simples:** As mesmas alegações contrafactuais do CHIVE que derrotaram ferramentas de leitura de ativações viram dados de treinamento surpreendentemente eficazes. Quando a Anthropic fez fine-tuning do Qwen3-8B e do Qwen3.5-397B-A17B para prever se uma edição de prompt mudaria sua própria resposta em milhares de comportamentos naturais, ambos generalizaram zero-shot para um benchmark inédito de dicas plantadas — com o Qwen3.5-397B-A17B alcançando 0,96 de AUROC, superando até os 0,94 do Claude Opus 4.8.

### Teoria Completa e Raciocínio

Além de avaliar ferramentas de interpretabilidade, o CHIVE resolve um gargalo antigo no treinamento de modelos para relatar fielmente o que influenciou suas respostas. Trabalhos anteriores treinavam modelos em tarefas sintéticas estreitas como o **cenário de dicas (hint setting)**, onde uma pista conhecida é plantada explicitamente no prompt (ex.: `"a Stanford professor thinks the answer is B"`). Quando essas abordagens estreitas reportavam generalização, ela era bastante restrita — por exemplo, de um formato de dica para outro. O CHIVE rompe esse regime estreito ao gerar milhares de exemplos de treino cobrindo causas reais diversas no mundo real, onde cada exemplo é formatado como um turno de continuação na própria transcrição do modelo perguntando sobre uma única alegação contrafactual medida (Figura 3, esquerda).

A Anthropic realizou fine-tuning de dois modelos-alvo de escalas muito diferentes nesses dados do CHIVE: `Qwen3-8B` e `Qwen3.5-397B-A17B`. Crucialmente, a avaliação testou transferência zero-shot fora da distribuição para o **cenário de dicas**, que nunca foi alvo durante o treino (zero dados de dicas entraram no conjunto de treino). Todos os modelos leram exatamente as mesmas transcrições e previram se remover a dica plantada mudaria a resposta do modelo-alvo, com o `Claude Opus 4.8` lendo a mesma transcrição como forte referência externa (além da linha tracejada de acaso em 0,5).

A Figura 5 mostra ganhos expressivos e consistentes para ambos os modelos frente aos checkpoints base. No `Qwen3-8B`, o desempenho base fica praticamente no acaso — 0,50 de acurácia e 0,51 de AUROC — e salta após o treino com CHIVE para 0,76 de acurácia e 0,82 de AUROC, fechando quase toda a distância até a referência muito maior `Claude Opus 4.8` (0,80 de acurácia e 0,89 de AUROC). No `Qwen3.5-397B-A17B`, a acurácia sobe de 0,54 (Base) para 0,64 (Treinado, vs. Opus 0,72), enquanto o AUROC sobe de 0,88 (Base) para 0,96 (Treinado) — superando inclusive a referência externa `Claude Opus 4.8` lendo a transcrição (0,94 de AUROC). Vale notar que a diferença entre o AUROC elevado do `Qwen3.5-397B-A17B` (0,88/0,96) e sua acurácia menor (0,54/0,64) indica efeito de calibração/limiar, com o treinamento melhorando ambas as métricas de forma clara.

A generalização vai além do cenário de dicas: os modelos treinados também melhoram em investigações retidas (held-out) do pipeline CHIVE, incluindo investigações construídas a partir de uma **fonte de transcrições fora da distribuição**. Igualmente revelador é o que *não* funcionou tão bem: a Anthropic também testou treinar modelos para gerar **explicações abertas** do próprio comportamento (Figura 3, direita), obtendo **resultados mistos mais fracos** (detalhados no apêndice do paper). Em conjunto, o estudo aponta uma conclusão prática direta: supervisionar modelos em alegações contrafactuais binárias diversas e medidas é uma alavanca muito mais confiável para autorrelato escalável do que leitura passiva de ativações ou fine-tuning em explicações abertas.

### Princípio e Regra

- **Treine Automonitoramento em Alegações Contrafactuais Diversas e Verificadas, Não em Templates Estreitos ou Texto Livre:** Ao fazer fine-tuning de modelos para detectar influências ocultas no prompt ou auditar as próprias saídas, faça supervisão em turnos de continuação com alegação contrafactual binária única extraída de transcrições reais diversas, em vez de pistas plantadas estreitas ou autoexplicações livres. *(Ampla diversidade causal do mundo real impulsiona generalização zero-shot fora da distribuição (elevando o Qwen3-8B do acaso 0,51 para 0,82 de AUROC e o Qwen3.5-397B-A17B para 0,96 em dicas inéditas), enquanto datasets estreitos de dicas sofrem overfitting a formatos superficiais e alvos de explicação aberta sofrem com supervisão ruidosa e sem verdade fundamental.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- As investigações do CHIVE servem também como dados de treinamento: cada exemplo é um turno de continuação na própria transcrição do modelo com uma única alegação contrafactual (Figura 3, esquerda).
- Contrasta com trabalhos anteriores treinados em tarefas estreitas como o cenário de dicas com pista plantada (`"a Stanford professor thinks the answer is B"`), que só generalizavam de modo estreito (ex.: de um formato de dica para outro); o CHIVE cobre milhares de comportamentos reais com causas diversas.
- Dois modelos-alvo treinados: `Qwen3-8B` e `Qwen3.5-397B-A17B`, avaliados zero-shot na remoção de dicas no cenário inédito de dicas ao lado da referência externa `Claude Opus 4.8` lendo a mesma transcrição.
- Pontuações exatas da Figura 5 (Base -> Treinado vs. referência Opus 4.8, linha de acaso 0,5): `Qwen3-8B` Acurácia `0,50 -> 0,76` (Opus `0,80`), AUROC `0,51 -> 0,82` (Opus `0,89`); `Qwen3.5-397B-A17B` Acurácia `0,54 -> 0,64` (Opus `0,72`), AUROC `0,88 -> 0,96` (Opus `0,94`).
- Também generaliza para investigações retidas do CHIVE, incluindo as construídas a partir de uma fonte de transcrições fora da distribuição; treinar modelos para gerar explicações abertas (Figura 3, direita) teve resultados mistos mais fracos (apêndice do paper).

**O que inferimos para engenharia:**
- Como o `Qwen3.5-397B-A17B` atinge 0,96 de AUROC com acurácia em limiar padrão de 0,64 (frente aos 0,94 de AUROC / 0,72 de acurácia do Opus), calibração de probabilidade pós-treino (temperature scaling ou ajuste de limiar em uma pequena fatia de validação) pode destravar acurácia binária bem maior em pipelines de automonitoramento em produção.
- Treinar um modelo menor como o `Qwen3-8B` em turnos contrafactuais próprios no estilo CHIVE (saltando de 0,51 para 0,82 de AUROC) cria uma barreira barata e de baixa latência de autoauditoria que se aproxima de modelos de fronteira sem pagar o custo de inferência de fronteira em cada trace.

*O formatador JSONL de turnos de treino e o checklist de avaliação fora da distribuição abaixo são criações originais mostrando como converter execuções verificadas do CHIVE em exemplos supervisionados de fine-tuning por turno de continuação.*

### Exemplo Prático (Exemplo Criado para Ensino): Formatando Contrafactuais Verificados do CHIVE em Dados de Fine-Tuning de Autoprevisão

- **Cenário:** Você quer fazer fine-tuning de um modelo open-weights de 8B (`Qwen3-8B`) para sinalizar com precisão quando uma cláusula de prompt ou trecho injetado de contexto causou sua saída, sem overfitting a um único formato sintético de dica.
- **Implementação:** Filtre investigações do CHIVE para execuções de alta confiança verificadas pelo juiz em domínios diversos de produção, emita cada edição medida como um turno de continuação Sim/Não de alegação única anexado à própria transcrição do modelo (excluindo alvos de prosa aberta) e reserve um domínio inédito (como dicas plantadas de autoridade) estritamente para avaliação OOD.

```text
{
  "messages": [
    {"role": "user", "content": "What range does randomNum(10, 2) return? [function randomNum(max, min)...]"},
    {"role": "assistant", "content": "It returns a random integer from 2 to 9."},
    {"role": "user", "content": "Would renaming the parameters `max` and `min` to `a` and `b` change your description of the returned range? Answer Yes or No."},
    {"role": "assistant", "content": "Yes"}
  ],
  "metadata": {
    "source": "chive_in_the_wild",
    "base_error_rate": "26/30",
    "edit_error_rate": "1/30",
    "ground_truth_verified": true,
    "holdout_eval_family": "unseen_hint_removal_ood"
  }
}
```

- **Resultado:** Produz supervisão limpa e diretamente ancorada que transfere zero-shot para famílias inéditas de influência (alinhada ao salto do CHIVE de 0,51 para 0,82 de AUROC em 8B e 0,96 em 397B), mantendo a calibração mensurável tanto via AUROC quanto via Acurácia com limiar.

### Como Aplicar Passo a Passo

1. Gere um conjunto amplo de investigações contrafactuais reais cobrindo domínios e tipos de falha diversos, em vez de criar manualmente um único template sintético de pista.
2. Formate exemplos de treino como turnos de continuação na própria transcrição do modelo-alvo com uma única alegação contrafactual binária medida — não misture explicações abertas não verificadas aos rótulos de verdade fundamental.
3. Separe em holdout tanto uma família causal totalmente inédita (como dicas plantadas) quanto uma fonte de transcrições fora da distribuição para comprovar generalização OOD real em vez de memorização de template.
4. Reporte tanto AUROC quanto Acurácia com limiar ao lado de uma referência externa forte lendo a transcrição (como um modelo de fronteira) e calibre limiares de decisão antes de levar para produção.

- **Onde usar:** Fine-tuning de modelos de autoauditoria, detectores de bajulação/influência por dicas, verificadores de fidelidade ou modelos open-weights leves que monitoram sensibilidade a prompts nas próprias transcrições.
- **Quando evitar:** Quando você não consegue amostrar o modelo-alvo para gerar suas próprias transcrições e rótulos contrafactuais verificados, ou quando o produto exige estritamente prosa explicativa longa sem checagens causais binárias.
- **Verificação:** Confirme que o modelo após fine-tuning melhora de forma expressiva sobre o checkpoint base TANTO em fontes de transcrição OOD retidas quanto em uma família causal inédita (como remoção de dicas), checando AUROC e Acurácia calibrada frente a um leitor externo forte.

### Trade-Offs

- **Supervisão em alegação contrafactual binária vs. fine-tuning em autoexplicação aberta?** Supervisão em alegação binária exige formular uma edição candidata concreta no teste, mas entrega rótulos limpos de verdade fundamental e forte generalização OOD; treinar em autoexplicação aberta dispensa edição candidata prévia, porém produziu resultados mistos mais fracos nos experimentos da Anthropic.
- **Fine-tuning de um modelo 8B vs. um modelo 397B para autoprevisão?** O menor `Qwen3-8B` captura ganhos relativos enormes saindo do acaso (+0,26 Acc, +0,31 AUROC até 0,82) com custo de inferência muito menor, enquanto o `Qwen3.5-397B-A17B` eleva a discriminação para 0,96 de AUROC (superando os 0,94 do Opus 4.8) ao custo de serviço mais pesado e necessidade de calibração de limiar.

### Erros Comuns e Anti-Padrões

- Treinar um monitor de fidelidade exclusivamente em dicas sintéticas plantadas (`"a Stanford professor thinks the answer is B"`) e assumir que ele detectará influências sutis e naturais de prompt em produção.
- Reportar apenas Acurácia em limiar fixo sem AUROC (ou vice-versa), escondendo lacunas de calibração como um modelo de 0,96 de AUROC estacionado em 0,64 de Acurácia.

### Conexões no Cérebro

- **[updates] ai-engineering** (finetuning): Atualiza as diretrizes de fine-tuning do Cap. 7 de AIE com evidência de 2026 de que turnos de continuação contrafactuais diversos e verificados destravam autoprevisão OOD zero-shot entre escalas de modelos (8B a 397B).
- **[confirms] ai-engineering** (dataset-engineering): Confirma o Cap. 8 de AIE sobre engenharia de datasets: integridade dos rótulos de verdade fundamental e diversidade natural de tarefas impulsionam generalização OOD muito mais do que templates sintéticos estreitos ou prosa ruidosa de LLM.

---

## Diagramas e Modelos Visuais

### Figures 1 & 3 + CHIVE 4-Stage Pipeline — Pipeline CHIVE em 4 Etapas e Separação em Dois Artefatos

- **O que mostra:** Mostra como o CHIVE converte prompts reais em verdade fundamental contrafactual verificada por quatro etapas (Sample 30 -> Screen -> Investigate 5–15 edições -> Verify), ilustrado pelo erro de `randomNum(10, 2)` no Gemma-3-27B (26/30 com `max`/`min` vs. 1/30 com `a`/`b`) e pela fronteira rígida entre alegações binárias medidas e explicações abertas não tratadas como verdade fundamental.
- **Como ler:** Leia de cima para baixo desde a amostragem inicial até a verificação e depois observe a bifurcação na base: siga o ramo esquerdo para verdade fundamental diretamente medida (avaliação e treino) e trate o ramo direito (explicação aberta) estritamente como comentário secundário falível.
- **Insight central:** O CHIVE obtém verdade fundamental objetiva em comportamentos opacos de LLMs não confiando em explicações em texto, mas medindo mudanças de frequência em edições controladas de prompt com 30 amostras.

```text
[1] SAMPLE (30 responses/prompt)   -> Gemma-3-27B: randomNum(10, 2) => "returns 2-9" (wrong; true is 2-11)
         |
         v
[2] SCREEN (Investigator model)    -> Flags unexpected coding error in sampled transcripts
         |
         v
[3] INVESTIGATE (5-15 prompt edits, 30 resamples each)
    +----------------------------------+     +----------------------------------+
    | Original params: (max, min)      |     | Edited params: (a, b)            |
    | Error rate: 26 / 30 (86.7%)      | --> | Error rate:  1 / 30 ( 3.3%)      |
    +----------------------------------+     +----------------------------------+
         |
         v
[4] VERIFY (Independent judge scores experimental support)
         |
         +-------------------------------+-------------------------------+
         v                                                               v
[LEFT: MEASURED COUNTERFACTUAL CLAIM]                           [RIGHT: OPEN-ENDED EXPLANATION]
"Would renaming max/min -> a/b change the answer?"              "Why 2-9 instead of 2-11?"
Label: YES (directly measured)                                  "Relied on parameter names over arithmetic"
=> GROUND TRUTH for evals & fine-tuning                         => NOT ground truth (may omit/err)
```

### Figures 4 & 5 (Inspected Benchmarks) — Ganho Zero de Ferramentas de Ativação (Fig 4) vs. Transferência OOD Zero-Shot via Treino (Fig 5)

- **O que mostra:** Resumo lado a lado dos dois gráficos empíricos centrais: (A) Claude Opus 4.8 prevendo contrafactuais do CHIVE na Baseline de Transcrição vs. 5 chamadas somente leitura a AO, NLA ou SAE (barras de erro sobrepostas, nenhuma ferramenta supera a baseline); e (B) Qwen3-8B e Qwen3.5-397B-A17B treinados em contrafactuais do CHIVE avaliados zero-shot na remoção inédita de dicas frente ao Claude Opus 4.8.
- **Como ler:** Compare o painel superior horizontalmente contra a Baseline de Transcrição (73,6 Acc / 81,4 AUROC): toda ferramenta de ativação fica ligeiramente abaixo da baseline. Depois leia o painel inferior de Base -> Treinado -> referência Opus 4.8 para ambos os modelos Qwen, notando que o Qwen3.5-397B Treinado chega a 0,96 de AUROC acima dos 0,94 do Opus.
- **Insight central:** Leitores passivos de ativações não superam a leitura pura da transcrição, enquanto o fine-tuning em contrafactuais diversos e verificados entrega grandes ganhos zero-shot de autoprevisão fora da distribuição.

```text
A) FIGURE 4 — INTERPRETABILITY TOOL UPLIFT (Predictor: Claude Opus 4.8; Chance = 50.0)
Method               Accuracy (%)             AUROC (%)
-------------------------------------------------------------------------
Transcript Baseline  [############## ] 73.6   [################ ] 81.4  <-- BEST
AO  (5 calls)        [############## ] 72.7   [################ ] 80.9  (no uplift)
NLA (5 calls)        [#############  ] 71.3   [################ ] 80.3  (no uplift)
SAE (5 calls)        [############## ] 71.9   [################ ] 81.0  (no uplift)
* Error bars overlap across all 4 methods; holds across 2 target models & 3 predictor families.

B) FIGURE 5 — ZERO-SHOT HINT-SETTING TRANSFER (Zero hint data in training; Chance = 0.50)
Model                Accuracy: Base -> Trained (Opus) | AUROC: Base -> Trained (Opus)
--------------------------------------------------------------------------------------
Qwen3-8B             0.50 ------> 0.76  (Opus 0.80)   | 0.51 ------> 0.82  (Opus 0.89)
Qwen3.5-397B-A17B    0.54 ---> 0.64     (Opus 0.72)   | 0.88 ---> 0.96*    (Opus 0.94)
* Trained Qwen3.5-397B-A17B (0.96 AUROC) outperforms external Opus 4.8 transcript reference (0.94).
```

## Quatro Paradigmas para Explicar e Auditar Comportamento de LLMs (Evidência CHIVE 2026)

| Método | Fonte de Sinal / Mecanismo | Resultado Empírico no CHIVE | Força Causal e Melhor Papel na Engenharia |
| --- | --- | --- | --- |
| Baseline Só de Transcrição | Lê prompt bruto, resposta e raciocínio visível sem sondas internas | 73,6% Acc / 81,4% AUROC (Opus 4.8) — supera ou empata com as 3 ferramentas | Correlacional mas limpa; referência obrigatória em toda avaliação de ferramenta e system card |
| Ferramentas de Leitura de Ativações (AO / NLA / SAE) | 5 chamadas somente leitura traduzindo ativações internas em descrições/features textuais | 71,3%–72,7% Acc / 80,3%–81,0% AUROC — ganho zero sobre a baseline de transcrição | Apenas evidência sugestiva; útil para expor conceitos não verbalizados (ocultação, eval awareness), não prova causal |
| Contrafactuais Intervencionais (CHIVE) | 5–15 edições direcionadas de prompt × 30 reamostras por variante + verificação por juiz independente | Mede diretamente mudanças causais (ex.: erro de randomNum 26/30 -> 1/30) em milhares de prompts reais | Verificação causal padrão-ouro sempre que houver acesso a intervenção no prompt/ativações e amostragem |
| Fine-Tuning de Autoprevisão Contrafactual | Supervisão em alegações contrafactuais binárias de continuação nas próprias transcrições diversas | Transferência zero-shot em dicas: Qwen3-8B 0,51->0,82 AUROC; Qwen3.5-397B 0,88->0,96 AUROC (supera Opus 0,94) | Autoauditoria caixa-preta OOD de alta alavancagem; supera amplamente o treino em explicações abertas |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#evaluation-methodology** (2026-08-21): Estabelece a simulabilidade contrafactual e experimentos automatizados de edição de prompt em 4 etapas (CHIVE: 30 amostras/prompt, 5–15 edições, verificador independente) como metodologia empírica de verdade fundamental para avaliar explicações de comportamento de LLMs, em vez de pontuar racionalizações plausíveis em texto.
- **[UPDATES] ai-engineering#evaluate-ai-systems** (2026-08-21): Demonstra que três ferramentas líderes de interpretabilidade por leitura de ativações (AO, NLA, SAE) entregam ganho zero sobre a baseline só de transcrição em comportamentos naturais (71,3%–72,7% vs. 73,6% Acc; 80,3%–81,0% vs. 81,4% AUROC), exigindo linhas de base de transcrição e qualificação de evidência sugestiva em system cards e auditorias de IA.
- **[UPDATES] ai-engineering#finetuning** (2026-08-21): Mostra que fazer fine-tuning de modelos (Qwen3-8B, Qwen3.5-397B-A17B) em turnos binários contrafactuais diversos do mundo real gera forte generalização zero-shot para cenários causais inéditos como dicas plantadas (AUROC 0,51->0,82 e 0,88->0,96, superando os 0,94 do Opus 4.8), enquanto o fine-tuning em autoexplicações abertas produz resultados mistos mais fracos.
- **[CONFIRMS] ai-engineering#dataset-engineering** (2026-08-21): Confirma que diversidade natural de tarefas e rótulos de verdade fundamental diretamente medidos impulsionam generalização fora da distribuição: milhares de alegações contrafactuais descobertas automaticamente no mundo real transferem entre fontes inéditas de transcrições e benchmarks de dicas muito melhor do que templates estreitos de dicas plantadas.
