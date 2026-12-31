# ART-37 · O Alerta Padrão de Burn Rate Aciona Plantão Uma Vez Por Requisição com Falha em Serviços de Baixo Tráfego

> Uma simulação em NumPy das regras multi-janela de burn rate do Google SRE Workbook em um SLO de 99,9% mostra que elas limitam a perda de orçamento e resetam mais rápido — mas abaixo de ~900 requisições/dia a precisão colapsa para um acionamento por erro.

- **Autor / Organização:** Lleg · Lleg
- **Publicado em:** 2026-10-22
- **Trilha:** Confiabilidade de Sistemas
- **Fonte Original:** https://lleg.dev/posts/burn-rate-alert-pages-per-failed-request/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/lleg-burn-rate-alert-low-traffic
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 15/15 extracted (0 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Times copiam rotineiramente as regras multi-janela e multi-burn-rate (MWMB) do Google SRE Workbook para todos os serviços sem conhecer o piso exato de tráfego onde elas quebram. Abaixo de cerca de 900 requisições/dia em um SLO de 99,9%, um serviço totalmente saudável operando dentro de seu orçamento de erro de 0,1% acorda o plantonista a quase cada requisição individual com falha.
- **Público-alvo:** Site Reliability Engineers (SREs), engenheiros de observabilidade e plataforma, desenvolvedores backend configurando regras de alerta Prometheus/SLO e líderes de engenharia responsáveis pela saúde do plantão.
- **Argumento central:** Alertas MWMB padrão garantem matematicamente um teto para o orçamento de erro gasto antes do acionamento (~2% ou ~5%) e aceleram drasticamente o reset após quedas curtas, mas assumem implicitamente volume suficiente para que uma falha isolada seja ruído estatístico. Em apenas uma ordem de grandeza de tráfego — de 0,1 req/s (~8.640/dia, zero falsos acionamentos) até 0,01 req/s (~864/dia, 25,8 acionamentos para 26 erros) — a precisão colapsa completamente enquanto a detecção continua rápida, obrigando o time a adotar remédios estruturais do Workbook ou aceitar o trade-off de incidentes pequenos de um piso mínimo de falhas.
- **Progressão:** O artigo define SLO, orçamento de erro e a aritmética de burn rate (14,4× e 6× para 99,9%/30d), explica a regra de concordância entre duas janelas, documenta uma simulação em NumPy de ~160 linhas (`burn-rate-sim.py`) comparando MWMB, LONG e TEN, valida empiricamente o teto de ~2%/~5% de orçamento e a dinâmica de reset de 5 vs. 34 minutos, mapeia o penhasco de precisão em baixo tráfego de 0,003 a 100 req/s, testa uma heurística de piso mínimo de falhas somente no alerta e encerra com cinco ressalvas operacionais.

### Como Explicar para Humanos

Pense em um alerta de burn rate como um velocímetro para sua cota mensal de erros. Em uma rodovia movimentada (1.000 carros/s), medir a taxa de quebra em um trecho é suave e confiável. Em uma estrada vicinal tranquila (36 carros/hora), um único pneu furado representa 2,8% do tráfego — quase o dobro do limite de emergência de 1,44% — fazendo a sirene disparar a cada pneu furado mesmo quando a estrada está perfeitamente dentro da meta anual.

### Como Operacionalizar em LLMs

Sempre que projetar, revisar ou auditar alertas de burn rate de SLO (ex.: regras Prometheus/Sloth/Pyrra derivadas do Cap. 5 do Google SRE Workbook), nunca aplique padrões 14,4×/6× cegamente em serviços ou endpoints heterogêneos. Primeiro calcule o volume diário/horário de cada alvo e a razão entre o endpoint mais movimentado e o mais quieto: para um SLO de 99,9% em 30 dias, o MWMB perde precisão abruptamente abaixo de ~8.640 req/dia (0,1 req/s) e aciona ~1:1 por erro abaixo de ~900 req/dia (0,01 req/s). Verifique a linha de ticket para queima lenta (<6×), considere erros reais em rajada via replay histórico, valide se 44 minutos de detecção a 2% de erro ou 34 minutos de reset após quedas de 5 minutos atendem o negócio e, em alvos de baixo tráfego, escolha conscientemente entre os remédios do Workbook (agrupamento, tráfego sintético, retries, SLO menor) ou uma guarda de número mínimo de falhas na janela longa.

## Princípios Centrais

- **Alertas de Burn Rate Limitam Perda de Orçamento, Não Tempo de Detecção:** Limiares multi-janela de burn rate garantem que um incidente consuma uma fração fixa do orçamento de 30 dias (~2% ou ~5%) antes do plantão, independente da severidade — o que também significa que queimas moderadas (ex.: 2% de erro) aguardam dezenas de minutos (44 min) antes de disparar.
- **Janelas Curtas Cortam Cauda de Oscilações, Mas Linhas Lentas Ainda Persistem:** Exigir concordância de uma janela curta de 1/12 reseta oscilações de 1 minuto em 5 minutos em vez de 60, mas uma queda total de 5 minutos ainda ativa a linha de 6h/30m e mantém o alerta ativo por 34 minutos até a janela de 30 minutos esvaziar.
- **Regras de Burn Rate Assumem Que Uma Falha É Ruído Estatístico:** A matemática padrão de burn rate colapsa assim que uma única falha empurra a taxa horária acima do limiar rápido; em um SLO de 99,9%, a precisão cai de zero falsos acionamentos em ≥8.640 req/dia para ~1 acionamento por erro abaixo de ~900 req/dia.
- **Audite a Razão Entre Endpoint Mais Quente e Mais Quieto Antes de Padronizar Regras:** Um único conjunto de regras de burn rate que funciona perfeitamente em rotas de alto volume gera fadiga severa de alertas nos endpoints ou microsserviços mais quietos da mesma frota.
- **Guardas Somente no Alerta Trocam Detecção de Mini-Incidentes por Precisão no Plantão:** Quando não é possível adicionar tráfego sintético, agrupar serviços, fazer retries ou reduzir o SLO, um piso mínimo de falhas na janela horária silencia falsos acionamentos — ao preço explícito de perder quedas breves em que apenas 1 ou 2 requisições falham.

---

## 1. Aritmética de Burn Rate de SLO e a Regra de Concordância Entre Duas Janelas

- **Seção original:** Three terms, defined once & The rule: two windows that must agree
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/lleg-burn-rate-alert-low-traffic#slo-burn-rate-and-mwmb-mechanics

> **Em linguagem simples:** O burn rate traduz um orçamento de confiabilidade de 30 dias em velocidade horária de consumo, e as regras de plantão do Google SRE Workbook pareiam cada janela longa de impacto com uma janela curta de 1/12 do tamanho para acionar somente quando uma fatia relevante do orçamento está queimando agora.

### Teoria Completa e Raciocínio

Lleg ancora a análise em três termos precisamente definidos a partir do Capítulo 5 do The Site Reliability Workbook do Google. Um SLO (Service Level Objective) é uma meta de confiabilidade como 99,9% das requisições bem-sucedidas em 30 dias. O orçamento de erro (error budget) é o complemento disso: 0,1% das requisições podem falhar ao longo de toda a janela de 30 dias. O burn rate mede o quão rápido o serviço consome essa cota em relação ao ritmo constante que a esgotaria exatamente em 30 dias. Um burn rate de 1× faz o orçamento durar os 30 dias inteiros; em um SLO de 99,9%, um burn rate de 14,4× equivale a uma taxa de erro de 1,44% e esgota o orçamento mensal completo em 50 horas.

A famosa constante 14,4× do Workbook é pura aritmética, não um número arbitrário. Em 30 dias existem 720 horas; gastar 2% do orçamento de 30 dias em apenas uma hora exige queimar a 0,02 × 720 = 14,4 vezes o ritmo normal. Da mesma forma, gastar 5% do orçamento mensal em 6 horas exige queimar a (0,05 / 6) × 720 = 6× o ritmo normal (uma taxa de erro de 0,6% em um SLO de 99,9%). O Workbook recomenda 2% em 1 hora e 5% em 6 horas como pontos de partida razoáveis para acionamento de plantão.

Contudo, alertar apenas sobre uma janela longa única (como 'taxa de erro na última hora > 14,4×') sofre de atraso severo no reset: após o fim do incidente, a média da última hora permanece alta até os minutos ruins saírem da janela, mantendo o alerta disparado muito depois da recuperação. O Workbook corrige isso exigindo que uma segunda janela muito mais curta — 1/12 da janela longa — concorde simultaneamente acima do mesmo burn rate. Para um SLO de 99,9%, a configuração padrão de duas linhas para plantão é: Linha 1 = janela longa de 1 hora E janela curta de 5 minutos com burn rate 14,4× (2% do orçamento); Linha 2 = janela longa de 6 horas E janela curta de 30 minutos com burn rate 6× (5% do orçamento). Avaliada a cada minuto, a regra aciona se qualquer uma das linhas tiver ambas as janelas acima do limiar: a janela longa confirma que o dano é grande o bastante para importar e a janela curta confirma que o problema ainda está acontecendo. Uma terceira linha do Workbook (janela longa de 3 dias, janela curta de 6 horas, burn rate 1×) abre ticket em vez de acionar plantão e foi deixada de fora da simulação.

### Princípio e Regra

- **Pareie Janelas de Dimensão de Dano com Janelas Curtas de Incidente Ativo:** Derive os limiares de burn rate diretamente da fração do orçamento de erro e do tamanho da janela (`fração_orçamento * horas_slo / horas_alerta`), pareando cada janela longa com uma janela curta de 1/12 para refletir tanto impacto acumulado quanto falha ainda ativa. *(Sem derivação explícita pelo orçamento, as constantes de alerta viram números mágicos copiados sem critério; sem a janela curta de 1/12, incidentes passageiros deixam o plantão tocando por horas após a recuperação.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Exemplo de SLO: 99,9% das requisições bem-sucedidas em 30 dias; orçamento de erro = 0,1% de falhas permitidas em 30 dias.
- Definição de burn rate (Google SRE Workbook Cap. 5): quão rápido, relativo ao SLO, o serviço consome o orçamento de erro. Burn rate 1 dura 30 dias; burn rate 14,4 = taxa de erro de 1,44% em SLO de 99,9%, esgotando o orçamento em 50 horas.
- Derivação: 30 dias = 720 horas; 2% do orçamento em 1 hora = 0,02 × 720 = 14,4×; Workbook recomenda 2% em 1h e 5% em 6h como números iniciais razoáveis para plantão.
- Diretriz da janela curta: 1/12 da janela longa. Tabela de plantão: (1h longa, 5m curta, burn rate 14,4, 2% orçamento) OU (6h longa, 30m curta, burn rate 6, 5% orçamento). Avaliada a cada minuto.
- Terceira linha do Workbook (3 dias longa, 6 horas curta, burn rate 1) abre ticket em vez de acionar plantão e foi omitida da simulação.

**O que inferimos para engenharia:**
- Como o burn rate multiplica o orçamento de erro `(1 - SLO)`, mudar um SLO de 99,9% para 99,99% mantém os multiplicadores 14,4× e 6× iguais para 30 dias, mas reduz em 10× os limiares brutos de taxa de erro (para 0,144% e 0,06%), o que também multiplica por 10× o piso de tráfego necessário.
- Expressar regras no Prometheus em função explícita do orçamento de erro (ou gerá-las via recording rules) torna mudanças de SLO e revisões multi-serviço muito menos sujeitas a erro do que fixar percentuais literais como `0.0144`.

*A definição de regra PromQL abaixo é uma criação original codificando fielmente a estrutura exata de duas linhas MWMB para SLO 99,9% descrita no artigo de Lleg.*

### Exemplo Prático (Exemplo Criado para Ensino): Regra Padrão MWMB de Duas Linhas em PromQL (SLO 99,9% / 30d)

- **Cenário:** Você precisa implementar alertas de plantão do Capítulo 5 do Google SRE Workbook para uma API HTTP com SLO de disponibilidade de 99,9% em 30 dias usando intervalos de avaliação de 1 minuto.
- **Implementação:** Pré-calcule recording rules da taxa de erro nas janelas deslizantes de 5m, 30m, 1h e 6h e acione plantão quando o par rápido (1h E 5m > 14,4 × 0,001) ou o par médio (6h E 30m > 6 × 0,001) estiver ativo, mantendo uma regra separada de ticket para 3d/6h a 1×.

```text
# Prometheus alerting rules (evaluation_interval: 1m, SLO = 99.9%, budget = 0.001)
groups:
  - name: slo_burn_rate_99_9
    interval: 1m
    rules:
      - alert: HighErrorBudgetBurnPage
        expr: |
          (
            job:http_error_ratio:rate1h  > (14.4 * 0.001)
            and
            job:http_error_ratio:rate5m  > (14.4 * 0.001)
          )
          or
          (
            job:http_error_ratio:rate6h  > (6 * 0.001)
            and
            job:http_error_ratio:rate30m > (6 * 0.001)
          )
        labels:
          severity: page
      - alert: SlowErrorBudgetBurnTicket
        expr: |
          job:http_error_ratio:rate3d > (1 * 0.001)
          and
          job:http_error_ratio:rate6h > (1 * 0.001)
        labels:
          severity: ticket
```

- **Resultado:** Codifica exatamente os limites de 2%/1h e 5%/6h com verificação de reset na janela de 1/12, separando explicitamente o roteamento de ticket para queimas lentas.

### Como Aplicar Passo a Passo

1. Defina a meta de SLO e o período de medição (ex.: 99,9% em 30 dias = 720 horas) para deixar explícito o orçamento de erro `B = 1 - SLO`.
2. Calcule os multiplicadores de burn rate a partir dos tetos de perda desejados (`burn_rate = fração_orçamento * horas_período / horas_janela_longa`), como 14,4× para 2% em 1h e 6× para 5% em 6h.
3. Anexe uma janela curta de 1/12 a cada janela longa (5m para 1h, 30m para 6h) e exija que AMBAS as janelas da linha superem o limiar antes de acionar plantão.
4. Configure separadamente a linha de ticket para queima lenta (3d/6h a 1×) para que vazamentos abaixo de 6× não esgotem o orçamento em silêncio.

- **Onde usar:** Serviços orientados a requisições com SLIs claros de sucesso/falha e tráfego suficiente para estatística baseada em razão (tipicamente ≥0,1 req/s para um SLO de 99,9%).
- **Quando evitar:** Serviços de baixo tráfego ou endpoints quietos onde uma única requisição com falha empurra a taxa horária acima de `14,4 * (1 - SLO)`, ou jobs batch/cron sem fluxo contínuo de requisições.
- **Verificação:** Confirme que multiplicar o burn rate de cada linha por `(1 - SLO)` corresponde ao percentual bruto esperado (1,44% e 0,6% para 99,9%) e que as janelas curta e longa estão unidas por `AND` lógico.

### Trade-Offs

- **Concordância de duas janelas (MWMB) vs. regra de janela longa única?** Adicionar a janela curta de 1/12 preserva praticamente a mesma proteção de orçamento enquanto reduz drasticamente o tempo de alerta pós-recuperação, ao custo de recording rules um pouco mais complexas e de ignorar picos minúsculos que se recuperam antes de a janela longa cruzar o limiar.
- **Usar padrões 14,4×/6× do Workbook vs. constantes customizadas para o SLO?** Os padrões do Workbook padronizam a semântica de plantão entre times para SLOs de 99,9% em 30 dias, mas janelas diferentes de 30 dias ou tolerâncias distintas de orçamento exigem recalcular os burn rates a partir dos primeiros princípios.

### Erros Comuns e Anti-Padrões

- Fixar limiares literais de 14,4% ou 1,44% de erro sem vinculá-los ao orçamento real de erro e à duração da janela do SLO do serviço.
- Implantar apenas as duas linhas de plantão omitindo a linha de ticket de 3 dias/6 horas a 1×, deixando queimas lentas abaixo de 6× totalmente invisíveis.

### Conexões no Cérebro

- **[extends] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Operacionaliza a governança de características arquiteturais de confiabilidade do FSA2 em fitness functions concretas de orçamento de erro em janela dupla.
- **[confirms] fundamentos-arq** (identifying-architecture-characteristics): Confirma o princípio do FSA2 de que metas de disponibilidade precisam ser traduzidas em limiares objetivos e mensuráveis, não aspirações vagas.

---

## 2. Verificação Empírica: Perda de Orçamento Limitada, Casos de Borda e Resets de 5 vs. 34 Minutos

- **Seção original:** How I tested it, What the rules guarantee: a cap on budget lost & What the short window buys: faster reset
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/lleg-burn-rate-alert-low-traffic#simulation-budget-cap-and-reset-behavior

> **Em linguagem simples:** Simular 1.000 req/s em NumPy prova que o MWMB limita a perda de orçamento perto de 2% ou 5% em qualquer tamanho de queda e reduz alertas de oscilações de 1 minuto de 60 para 5 minutos — mas revela três sutilezas: 1,44% exatos espera 151 minutos, abaixo de 0,6% queima 17%/dia em silêncio e uma queda total de 5 minutos ainda persiste por 34 minutos via Linha 2.

### Teoria Completa e Raciocínio

Para verificar na prática o que as regras do Workbook garantem, Lleg construiu o `burn-rate-sim.py` (~160 linhas em Python 3.12.10 com NumPy 2.5.3, semente aleatória fixa, ~6 segundos de execução nos Experimentos E1–E5). O tráfego é gerado em buckets de 1 minuto: o número de requisições vem de uma distribuição de Poisson e as falhas de uma distribuição binomial sobre esse total. A cada minuto, cada regra avalia a razão `falhas / requisições` na janela deslizante como uma recording rule; uma janela sem requisições não produz valor e resulta em falso. Lleg comparou três regras: MWMB (as duas linhas multi-janela), LONG (as mesmas janelas longas de 1h e 6h sem verificação de janela curta) e TEN (a abordagem mais simples do Workbook: taxa de erro em 10 minutos igual ou acima do limiar do SLO). As limitações são declaradas logo de início: erros independentes como cara ou coroa (sem rajadas reais), tráfego constante, sem atraso `for:`, sem regra de ticket e apenas SLO de 99,9%.

Sob tráfego alto estável (1.000 req/s) com taxa de erro constante repentina (Experimento E2), o MWMB cumpre sua promessa central: o orçamento consumido antes do acionamento é limitado pelo limiar do alerta, não pela gravidade da queda. Uma queda de 100% aciona em 1 minuto (2,31% do orçamento gastos), 50% de erro também fica em 2,31%, 10% de erro aciona em 9 minutos (2,08%), 5% gasta 2,08% e 2% de erro aciona em 44 minutos (2,04%). Queimas mais lentas entre 6× e 14,4× são capturadas pela Linha 2 perto de 5% do orçamento: 0,72% gasta 5,02%, 1% gasta 5,02% e 1,44% gasta 5,03%. Dois detalhes de borda se destacam: primeiro, exatamente em 1,44% de erro (14,4× cravado), a janela de 1 hora fica NO limiar e não estritamente ACIMA dele, então a Linha 1 nunca dispara e a Linha 2 captura após 151 minutos (5,03% gastos); segundo, qualquer taxa abaixo de 0,6% (6×) nunca aciona plantão — 0,5% sustentados por um dia consomem ~17% do orçamento mensal sem nenhum alerta, provando por que a linha de ticket de 3 dias/6 horas é indispensável.

No experimento de reset (Experimento E3), Lleg simulou quedas totais de 100% com duração de 1 a 60 minutos a 1.000 req/s e contou quantos minutos o alerta ficou ativo desde o início da queda. Comparando MWMB vs. LONG: queda de 1 minuto manteve o MWMB ativo por 5 minutos vs. 60 minutos no LONG; 2 minutos -> 6 vs. 61; 5 minutos -> 34 vs. 362; 10 minutos -> 39 vs. 367; 30 minutos -> 59 vs. 387; e 60 minutos -> 89 vs. 417 minutos. Embora a oscilação de 1 minuto reproduza a famosa manchete do Workbook ('cinco minutos depois, em vez de uma hora depois'), a queda de 5 minutos expõe uma interação pouco óbvia: o MWMB ficou ativo por 34 minutos — e não 5 — porque 5 minutos de falha total representam 1,4% de uma janela de 6 horas, acima do limiar de 0,6% da Linha 2, mantendo o alerta ligado até a janela curta de 30 minutos da Linha 2 esvaziar após a recuperação. Essa permanência de ~30 minutos é aceitável para uma queda real de 5 minutos, mas desmente a expectativa ingênua de reset sempre em 5 minutos.

### Princípio e Regra

- **Simule Interações Entre Múltiplas Linhas em Vez de Confiar na Intuição de Uma Linha:** Teste regras compostas de alerta em varreduras de severidade e de duração antes do deploy para expor transições exatas de limiar, lacunas de queima lenta sem plantão e persistência de reset entre linhas. *(Quando duas linhas combinadas por OR compartilham o mesmo fluxo de erros, a linha mais lenta (6h/30m) governa tanto transições de fronteira (1,44% exatos -> 151 min) quanto o tempo de reset pós-recuperação (queda de 5 min -> 34 min) de maneiras que modelos mentais de linha única não preveem.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Script de simulação: `burn-rate-sim.py`, ~160 linhas de NumPy (Python 3.12.10, NumPy 2.5.3, semente aleatória fixa, ~6s de execução); Experimentos E1–E5 mapeiam tabela de piso de tráfego, gráfico de orçamento, gráfico de reset, tempos de detecção de queda real e tabela de piso de falhas.
- Mecânica do modelo: buckets de 1 minuto, sorteio Poisson para requisições, sorteio binomial para falhas, avaliação a cada minuto da razão na janela deslizante; janela vazia (0 requisições) não gera valor e condição fica falsa. Compara MWMB, LONG e TEN (taxa de erro em 10 min >= limiar SLO).
- Limitações declaradas: erros independentes como moeda (falhas reais vêm em rajadas), tráfego constante, sem atraso `for:`, sem regra de ticket, apenas SLO de 99,9%.
- Orçamento gasto antes do alerta MWMB a 1.000 req/s (avaliação 1 min): 0,72%->5,02%, 1%->5,02%, 1,44%->5,03%, 2%->2,04%, 5%->2,08%, 10%->2,08%, 50%->2,31%, 100%->2,31%. Tempo até acionar: 100%->1 min, 10%->9 min, 2%->44 min.
- Casos de borda: em exatamente 1,44% (14,4×), a janela de 1h fica no limiar e não acima -> Linha 1 nunca dispara -> Linha 2 pega após 151 minutos (5% gastos); abaixo de 0,6% (6×) nunca aciona (0,5% por 1 dia queima ~17% do orçamento mensal sem alerta).
- Minutos totais com alerta ativo desde o início da queda total (1.000 req/s), MWMB vs LONG: 1m->5 vs 60; 2m->6 vs 61; 5m->34 vs 362; 10m->39 vs 367; 30m->59 vs 387; 60m->89 vs 417. Na queda de 5 min, 5 min de falha total = 1,4% de 6h (>0,6% da Linha 2), obrigando a janela curta de 30m a esvaziar (34 min no total).

**O que inferimos para engenharia:**
- Usar desigualdade estrita (`>`) vs. não estrita (`>=`) muda a transição exatamente em 14,4× (1,44%), embora no tráfego real ruidoso taxas constantes raramente permaneçam cravadas na fronteira.
- A queda de 100% gastar 2,31% em vez de exatamente 2,00% reflete a quantização discreta da avaliação de 1 minuto: um minuto inteiro de falha total consome `1 / (720 * 60 * 0,001) = 2,31%` do orçamento de 30 dias antes do primeiro ciclo de avaliação disparar.

*O pequeno harness de simulação em NumPy abaixo é um trecho pedagógico original reproduzindo o loop de avaliação MWMB em janela deslizante e a checagem de tempo de reset descritos por Lleg.*

### Exemplo Prático (Exemplo Criado para Ensino): Simulador Determinístico de Severidade e Reset de Burn Rate (Blueprint NumPy)

- **Cenário:** Antes de colocar novas regras de alerta de SLO em produção, você quer verificar tanto o orçamento máximo gasto antes do plantão quanto por quanto tempo uma queda total de 5 minutos mantém o alerta ativo.
- **Implementação:** Calcule somas móveis sobre buckets de 1 minuto para janelas de 5m, 30m, 1h e 6h, avalie `(rate1h > 0.0144 & rate5m > 0.0144) | (rate6h > 0.006 & rate30m > 0.006)` e inspecione tanto o orçamento queimado no primeiro disparo quanto o total de minutos ativos.

```text
import numpy as np

def rolling_ratio(errs, reqs, w):
    cs_e = np.cumsum(np.insert(errs, 0, 0))
    cs_r = np.cumsum(np.insert(reqs, 0, 0))
    win_e = cs_e[w:] - cs_e[:-w]
    win_r = cs_r[w:] - cs_r[:-w]
    ratio = np.zeros_like(win_e, dtype=float)
    mask = win_r > 0
    ratio[mask] = win_e[mask] / win_r[mask]
    return ratio  # empty windows stay 0.0 (condition False)

# 5-min full outage at 1,000 req/s (60,000 req/min) inside a 12-hour trace
reqs = np.full(720, 60_000)
errs = np.zeros(720)
errs[360:365] = 60_000  # 5-minute 100% outage starting at t=360

r5, r30 = rolling_ratio(errs, reqs, 5)[355:], rolling_ratio(errs, reqs, 30)[330:]
r60, r360 = rolling_ratio(errs, reqs, 60)[300:], rolling_ratio(errs, reqs, 360)
row1 = (r60 > 0.0144) & (r5 > 0.0144)
row2 = (r360 > 0.006) & (r30 > 0.006)
print('Total MWMB firing minutes for 5m outage:', int((row1 | row2).sum()))  # ~34 min
```

- **Resultado:** Confirma em milissegundos que a Linha 2 mantém o alerta ativo por ~34 minutos após uma queda de 5 minutos e permite testar SLOs customizados antes de subir regras para o Alertmanager.

### Como Aplicar Passo a Passo

1. Escreva uma simulação offline leve (ou faça replay contra logs reais de 1 minuto de requisições/erros) cobrindo seu SLO exato e intervalo de avaliação.
2. Execute uma varredura de severidade de `0,5 * (1 - SLO)` até 100% de erro para confirmar onde a Linha 1 passa o bastão para a Linha 2 e onde o plantão deixa de disparar.
3. Verifique se uma regra de ticket cobre a faixa silenciosa abaixo de `6 * (1 - SLO)` (ex.: 0,5% de erro queimando ~17% do orçamento mensal por dia).
4. Execute uma varredura de duração (quedas totais de 1m, 2m, 5m, 10m e 30m) para que o plantão saiba que uma queda de 5 minutos permanece ativa por ~34 minutos por design, e não por alerta travado.

- **Onde usar:** Sempre que implantar uma nova política de alertas de SLO, alterar metas de SLO (ex.: 99,9% → 99,95%) ou ajustar intervalos de avaliação e tamanhos de janela.
- **Quando evitar:** Não confunda números de simulação sintética com tráfego constante e erros independentes com previsões exatas de produção quando seu fluxo real de erros for fortemente em rajadas ou diurno.
- **Verificação:** Confirme que seu harness de teste reproduz tanto o teto limitado de orçamento (~2% Linha 1 / ~5% Linha 2) quanto a transição de queima lenta para ticket antes de habilitar rotas de plantão.

### Trade-Offs

- **Manter a permanência de 34 min da Linha 2 (6h/30m) após queda de 5 min vs. encurtar a janela média?** Manter o alerta por 34 minutos após uma queda total de 5 minutos garante que um humano investigue um incidente real; encurtar a janela reseta mais rápido, mas enfraquece a detecção de queimas de velocidade média (6×–14,4×).
- **Simulação sintética de Monte Carlo vs. replay histórico de logs de produção?** Simulações sintéticas em NumPy revelam garantias matemáticas exatas e penhascos em ~6 segundos sem exigir meses de dados, enquanto o replay de produção é necessário para capturar rajadas reais e vales diurnos de tráfego.

### Erros Comuns e Anti-Padrões

- Assumir que o MWMB sempre reseta em 5 minutos após qualquer queda sem considerar a janela curta de 30 minutos da Linha 2.
- Confiar exclusivamente nas linhas de plantão achando que vazamentos lentos de 0,3%–0,5% acabarão acionando antes de devorar grande parte do orçamento mensal.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirma o conselho do PRAG de testar condições de fronteira e invariantes explicitamente — revelando a transição de 151 min em 1,44% exatos e a permanência de 34 min da Linha 2.
- **[confirms] legacy-code** (working-with-feedback): Ecoa a ênfase de Feathers em ciclos de feedback rápidos e determinísticos: uma simulação de 6 segundos com semente fixa expõe falhas de alerta muito antes de acordar engenheiros às 3h da manhã.

---

## 3. O Piso de Baixo Tráfego: Por Que a Precisão Colapsa em um Penhasco de 10× de Tráfego

- **Seção original:** Where it breaks: the traffic floor
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/lleg-burn-rate-alert-low-traffic#low-traffic-precision-collapse

> **Em linguagem simples:** Em um SLO de 99,9%, as regras MWMB padrão quebram bruscamente ao longo de uma queda de 10× no tráfego: em ≥0,1 req/s (~8.640/dia) os falsos alertas são zero, enquanto em ≤0,01 req/s (~864/dia) uma única falha empurra ambas as janelas acima de 14,4×, acionando plantão uma vez por erro em um serviço totalmente saudável.

### Teoria Completa e Raciocínio

O Google SRE Workbook alerta em uma única frase que alertas de burn rate podem causar problemas em sistemas com baixa taxa de requisições, exemplificando com 10 requisições por hora, onde uma única falha equivale a 10% de erro — um burn rate de 1.000× em um SLO de 99,9%. Lleg quantifica a fronteira exata no Experimento E1 simulando 24 meses por nível de tráfego em um serviço cuja taxa real de erro é exatamente 0,1% (ou seja, 100% dentro do orçamento e que idealmente geraria zero acionamentos).

A tabela da simulação de 24 meses revela um penhasco de precisão cortante ao longo de seis patamares de tráfego. A 0,003 req/s (260 req/dia, 7 falhas/mês), o MWMB acionou 7,0 vezes/mês (TEN: 7,0). A 0,01 req/s (864 req/dia, 1 requisição a cada 100 segundos, 26 falhas/mês), o MWMB acionou 25,8 vezes/mês (TEN: 25,7) — praticamente um plantão para cada requisição individual com falha. A 0,03 req/s (2.592 req/dia, 78 falhas/mês), o MWMB caiu para 9,2 acionamentos/mês (TEN: 76,6). Em 0,1 req/s (8.640 req/dia, 261 falhas/mês), o MWMB zerou em 0,0 acionamentos/mês enquanto o TEN ainda disparou 244,8 vezes/mês. A 1 req/s (86.400 req/dia, 2.585 falhas/mês), o MWMB seguiu em 0,0 contra 1.380 no TEN; a 100 req/s (8.640.000 req/dia, 259.060 falhas/mês), MWMB seguiu em 0,0 contra 3.072 no TEN. Assim, o TEN confirma o veredito de baixa precisão do Workbook em qualquer escala, enquanto o MWMB sai de um alerta por erro para zero falsos alertas dentro de um único fator de 10× de tráfego (0,01 → 0,1 req/s).

A causa raiz é aritmética discreta elementar. A 0,01 req/s, uma hora deslizante contém cerca de 36 requisições, e a Linha 1 dispara acima de 1,44% de falhas. Uma única falha em 36 requisições equivale a 2,8% — quase o dobro do limiar — e a janela curta de 5 minutos contém apenas ~3 requisições (logo 1 falha dá ~33%), fazendo ambas as janelas concordarem imediatamente diante de um único erro azarado. A 0,03 req/s (~108 req/hora), ultrapassar 1,44% exige 2 falhas próximas; em 0,1 req/s (~360 req/hora), exige 6 falhas na mesma hora, o que quase nunca ocorre por acaso com taxa real de 0,1%. De forma crucial, o Experimento E4 prova que a detecção (revocação) não falha em baixo tráfego: em uma queda de 100%, o MWMB continuou acionando rápido com mediana de 4 minutos a 0,003 req/s, 2 minutos a 0,01 req/s e 1 minuto de 0,03 req/s em diante. A detecção segue rápida; é a precisão que colapsa porque, nesse volume, um erro normal é estatisticamente indistinguível de um incidente real.

### Princípio e Regra

- **Verifique Suficiência de Amostra Discreta Antes de Ativar Alertas por Razão:** Antes de ativar uma regra de burn rate, calcule `k = ceil(req_por_hora * burn_rate * (1 - SLO))`: se `k <= 2` (cerca de <2.600 req/dia em SLO 99,9%), espere falsos alertas vindos de erros normais dentro do orçamento; mire `k >= 6` (~8.640 req/dia em 99,9%) para precisão limpa do MWMB. *(A quantização inteira de pequenas contagens de erro (1 falha em 36 requisições = 2,8% > 1,44%) faz limiares de razão dispararem em erros aleatórios isolados, não importa o quão bem o serviço cumpra o SLO mensal.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Alerta do Google SRE Workbook: abordagens de burn rate podem causar problemas em sistemas com baixa taxa de requisições; exemplo do Workbook: 10 req/hora -> 1 falha = 10% de erro = burn rate de 1.000× em SLO de 99,9%.
- Simulação de 24 meses com taxa real exata de 0,1% (no SLO): 0,003 req/s (260/dia, 7 falhas/mês) -> 7,0 MWMB, 7,0 TEN; 0,01 req/s (864/dia, 26 falhas/mês) -> 25,8 MWMB, 25,7 TEN; 0,03 req/s (2.592/dia, 78 falhas/mês) -> 9,2 MWMB, 76,6 TEN; 0,1 req/s (8.640/dia, 261 falhas/mês) -> 0,0 MWMB, 244,8 TEN; 1 req/s (86.400/dia, 2.585 falhas/mês) -> 0,0 MWMB, 1.380 TEN; 100 req/s (8.640.000/dia, 259.060 falhas/mês) -> 0,0 MWMB, 3.072 TEN.
- Aritmética: a 0,01 req/s, 1 hora tem ~36 requisições (1/36 = 2,8% > 1,44%), janela curta de 5m tem ~3 requisições -> 1 falha aciona; a 0,03 req/s precisa de 2 falhas próximas; a 0,1 req/s (~360 req/h) precisa de 6 falhas.
- Penhasco acentuado: de 1 alerta por falha para quase nenhum dentro de um fator de 10× de tráfego. TEN aciona centenas a milhares de vezes/mês em todos os níveis (baixa precisão).
- Detecção de queda real de 100% segue rápida: mediana de 4 minutos a 0,003 req/s, 2 minutos a 0,01 req/s e 1 minuto a partir de 0,03 req/s. É a precisão que colapsa, não a detecção.

**O que inferimos para engenharia:**
- Mesmo um serviço com média geral de 50.000 req/dia pode cair abaixo do piso de 0,01–0,03 req/s durante vales de madrugada (ex.: 3h da manhã), disparando falsos alertas justamente quando acordar um engenheiro é mais custoso.
- Fatiar demais um monólito em dezenas de microsserviços pouco usados empurra diretamente o tráfego por serviço abaixo do piso de observabilidade de ~8.640 req/dia, tornando alertas SRE padrão inviáveis sem reagregação.

*A calculadora de pré-checagem de piso de tráfego abaixo é uma utilidade original aplicando a aritmética exata de limiar discreto de Lleg a quaisquer metas de SLO e taxas horárias de vale.*

### Exemplo Prático (Exemplo Criado para Ensino): Pré-Checagem de Piso de Tráfego e Precisão em Vale para SLO

- **Cenário:** Seu time de plataforma está habilitando um template padrão MWMB de 99,9% em 12 endpoints de API cujas taxas mínimas na madrugada variam de 0,005 req/s a 25 req/s.
- **Implementação:** Para cada endpoint, calcule o número inteiro mínimo `k` de falhas necessárias para cruzar `14,4 * (1 - SLO)` na hora mais quieta (`p05_hourly_reqs`). Marque qualquer endpoint com `k <= 2` como inseguro para MWMB puro e `k < 6` como limítrofe.

```text
import math

def audit_mwmb_floor(endpoint, quiet_rps, slo=0.999, fast_burn=14.4):
    req_per_hour = quiet_rps * 3600
    err_thresh = fast_burn * (1.0 - slo)  # 0.0144 for 99.9%
    # Strict > threshold: smallest integer failures k with k / req_per_hour > err_thresh
    k = math.floor(req_per_hour * err_thresh) + 1
    status = 'UNSAFE (pages ~1/error)' if k <= 1 else ('NOISY (borderline)' if k < 6 else 'SAFE')
    return f'{endpoint:18s} | {quiet_rps:6.3f} rps ({req_per_hour:6.0f}/h) | k={k:2d} fails/h | {status}'

for ep, rps in [('billing-export', 0.003), ('webhook-retry', 0.01), ('auth-refresh', 0.03), ('checkout-api', 0.1), ('search-api', 1.0)]:
    print(audit_mwmb_floor(ep, rps))
# billing-export -> k=1 (UNSAFE), webhook-retry -> k=1 (UNSAFE), auth-refresh -> k=2 (NOISY), checkout-api -> k=6 (SAFE)
```

- **Resultado:** Identifica antes do rollout exatamente quais endpoints ficam abaixo do piso de precisão limpa de ~8.640 req/dia para redirecioná-los a alertas agrupados, sondas sintéticas ou guardas de falhas mínimas.

### Como Aplicar Passo a Passo

1. Meça tanto o volume diário quanto a taxa de requisições na hora mais quieta (vale) por serviço e por endpoint alertado — não apenas médias globais da frota.
2. Calcule quantas falhas em 1 hora são necessárias para superar `fast_burn * (1 - SLO)` (`>1,44%` para 99,9%/30d).
3. Trate qualquer alvo que precise de 1–2 falhas/hora (≤~2.600 req/dia em 99,9%) como incompatível com plantão MWMB sem guarda, e trate ≥6 falhas/hora (~8.640 req/dia) como piso de precisão limpa.
4. Nunca substitua por regras ingênuas de janela curta como TEN (taxa de erro em 10 min ≥ limiar SLO), que geram centenas a milhares de falsos alertas/mês em todos os níveis de tráfego.

- **Onde usar:** Auditorias de onboarding de SLO, rollouts de templates Prometheus/Sloth, divisões em microsserviços e postmortems de fadiga de alertas de plantão.
- **Quando evitar:** Serviços de alto volume que permanecem confortavelmente acima de 1 req/s (~86.400 req/dia) mesmo nos vales mais fundos da madrugada não sofrem colapso de precisão por baixo tráfego.
- **Verificação:** Compare a contagem mensal de acionamentos contra as falhas mensais em serviços saudáveis de baixo tráfego: se `alertas_por_mes / falhas_por_mes` se aproximar de `1,0` enquanto o serviço cumpre o SLO, você está abaixo do piso de tráfego.

### Trade-Offs

- **Alertar por endpoint individual vs. agregar em toda uma camada de serviço?** Alertas por endpoint isolam falhas na hora em rotas quentes, mas empurram endpoints de cauda longa abaixo de 0,01–0,03 req/s onde todo erro aciona plantão; agregar endpoints quietos restaura a precisão estatística ao custo de triagem inicial menos granular.
- **Manter um SLO rígido de 99,9%/99,99% em um serviço interno de baixo tráfego vs. relaxar o SLO?** Cada 'nove' extra reduz em 10× a taxa de erro permitida e multiplica por 10× o piso de tráfego de precisão limpa; relaxar um SLO artificialmente rígido abaixa o piso de tráfego e alinha a sensibilidade ao impacto real de negócio.

### Erros Comuns e Anti-Padrões

- Aplicar exatamente o mesmo template de plantão MWMB de 99,9% em todos os microsserviços e endpoints da organização sem conferir o volume nas horas mais quietas.
- Recuar para alertas simples de limiar de SLO em 10 minutos (TEN) quando regras de burn rate parecem complexas — gerando centenas a milhares de falsos alertas/mês em todos os níveis de tráfego.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (service-granularity): Confirma os trade-offs de granularidade do Cap. 7 de SAHP: desintegrar serviços demais fragmenta o tráfego abaixo dos pisos de observabilidade onde alertas padrão de burn rate perdem precisão.
- **[confirms] philosophy-design** (decide-what-matters): Reforça o foco de Ousterhout em sinal vs. ruído: acordar engenheiros 26 vezes/mês por 26 erros dentro do orçamento treina o time a ignorar alertas.

---

## 4. Remédios Estruturais do Workbook vs. Piso Mínimo de Falhas Somente no Alerta

- **Seção original:** A cheap fix I tried, and its price
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/lleg-burn-rate-alert-low-traffic#minimum-failure-floor-and-remedies

> **Em linguagem simples:** Os quatro remédios do Google SRE Workbook para baixo tráfego exigem alterar o sistema, então Lleg testou uma heurística puramente na regra de alerta — exigir um número mínimo de falhas na hora deslizante — que zerou falsos alertas a 0,01 req/s (25,9 → 0,0/mês) adicionando 3 minutos à detecção de queda real, ao custo oculto de silenciar quedas minúsculas de 1–2 requisições.

### Teoria Completa e Raciocínio

O Site Reliability Workbook do Google prescreve quatro remédios para serviços de baixo tráfego: (1) gerar tráfego sintético (sondas/canários) para empurrar o volume acima do piso estatístico, (2) agrupar vários serviços pequenos em um único alerta agregado, (3) configurar clientes para fazer retry com backoff para que erros isolados transitórios não virem falhas visíveis ao usuário, ou (4) reduzir a meta de SLO para ampliar o orçamento de erro. Observe o que os quatro têm em comum: todos alteram o sistema, sua arquitetura, o comportamento do cliente ou o contrato de negócio.

Como experimento, Lleg avaliou uma heurística puramente na camada de alerta — explicitamente marcada como heurística própria do autor e NÃO como recomendação do Workbook: exigir uma contagem mínima de requisições com falha na janela deslizante de 1 hora antes de o alerta poder acionar (Experimento E5). A 0,01 req/s (taxa real exata de 0,1%), sem piso foram 25,9 falsos alertas/mês com mediana de 2 minutos para acionar em uma queda real de 100%. Exigir mínimo de 2 falhas em 1 hora derrubou falsos alertas para 0,7/mês com mediana de 3 minutos na queda real. Exigir mínimo de 3 falhas zerou completamente os falsos alertas (0,0/mês) estendendo a mediana de detecção de queda real de 2 para 5 minutos. Exigir 5 falhas manteve 0,0/mês e levou a mediana para 8 minutos. A 0,03 req/s, sem piso deu 8,5 falsos alertas/mês (mediana de 1 min na queda real), mínimo de 3 falhas caiu para 0,3/mês (mediana de 2 min) e mínimo de 5 falhas atingiu 0,0/mês (mediana de 3 min).

À primeira vista, 'mínimo de 3 falhas em 1 hora' a 0,01 req/s parece uma vitória limpa: zero falsos alertas em troca de 3 minutos extras em uma queda real. Porém, Lleg aponta o custo oculto que a tabela não mostra: em um serviço tão quieto (~36 requisições/hora), uma queda real pode falhar apenas 2 requisições antes de os usuários desistirem de tentar, e uma guarda de mínimo 3 ficaria completamente muda. Portanto, um piso mínimo de falhas não elimina o limite fundamental de informação do baixo tráfego — ele converte explicitamente acionamentos sem sentido em pequenos incidentes não detectados, cabendo ao time decidir qual dos dois custos dói mais para os usuários e para a escala de plantão.

### Princípio e Regra

- **Trate Pisos Mínimos de Falha Como Contratos Explícitos de Revocação vs. Precisão:** Prefira os remédios do Google SRE Workbook (agrupamento, sondas sintéticas, retries no cliente ou SLO ajustado) quando precisar de visibilidade sobre incidentes pequenos; ao adotar um piso mínimo de falhas na janela horária, documente exatamente o tamanho mínimo de incidente (`N` falhas) sobre o qual você optou por não acionar plantão. *(O baixo volume de requisições impõe um limite estatístico rígido — nenhuma fórmula de alerta distingue 1 requisição azarada de uma queda de 1 requisição sem adicionar sinal (sondas/agrupamento) ou aceitar uma contagem mínima de falhas.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Quatro remédios do Google SRE Workbook para baixo tráfego: (1) tráfego sintético, (2) agrupar vários serviços pequenos em um único alerta, (3) fazer clientes tentarem novamente com backoff, (4) reduzir o SLO — todos alteram o sistema.
- Heurística própria do autor somente no alerta (explicitamente NÃO proposta pelo Workbook): exigir um número mínimo de falhas na janela deslizante de 1 hora antes de o alerta poder disparar.
- Resultados do Experimento E5 a 0,01 req/s (no SLO vs. mediana em queda real de 100%): nenhum -> 25,9 alertas/mês, 2 min; mín 2 -> 0,7 alertas/mês, 3 min; mín 3 -> 0,0 alertas/mês, 5 min; mín 5 -> 0,0 alertas/mês, 8 min.
- Resultados do Experimento E5 a 0,03 req/s: nenhum -> 8,5 alertas/mês, 1 min; mín 3 -> 0,3 alertas/mês, 2 min; mín 5 -> 0,0 alertas/mês, 3 min.
- Custo oculto: em um serviço quieto, uma queda real pode falhar apenas 2 requisições antes de os usuários pararem de tentar, e um piso de mínimo 3 fica em silêncio — trocando incidentes pequenos perdidos por menos alertas sem sentido.

**O que inferimos para engenharia:**
- Um piso mínimo de falhas funciona melhor em serviços de baixo tráfego onde falhas isoladas têm baixa consequência (ex.: ferramenta interna de administração ou consumidor assíncrono de webhook), enquanto endpoints críticos de baixo volume (ex.: liquidação financeira corporativa ou login) são melhor atendidos por sondas sintéticas + health checks dedicados para que nem 1–2 falhas passem despercebidas.
- Combinar um piso mínimo de falhas para plantão (ex.: `>= 3` falhas em 1h para acordar) com um ticket ou aviso assíncrono para 1–2 falhas protege o sono sem deixar o time totalmente cego a mini-incidentes.

*A guarda PromQL abaixo é uma criação original implementando o piso mínimo de falhas em 1h de Lleg junto à regra MWMB padrão e anotação explícita do tamanho mínimo de incidente.*

### Exemplo Prático (Exemplo Criado para Ensino): Regra MWMB Protegida com Guarda de Mínimo de Falhas na Janela de 1h

- **Cenário:** Um serviço tranquilo de webhooks processa ~0,01 req/s (~864 req/dia) em um SLO de 99,9%, não pode rodar sondas sintéticas de escrita com segurança e está acordando o plantão ~26 vezes/mês mesmo cumprindo o SLO.
- **Implementação:** Adicione `and increase(http_requests_errors_total[1h]) >= 3` como guarda na expressão de plantão MWMB, documente o ponto cego aceito (<3 requisições com falha em 1h não acionam plantão) nas anotações do alerta e direcione falhas isoladas para um painel/ticket assíncrono.

```text
- alert: QuietWebhookHighBurnPage
  expr: |
    (
      (
        job:http_error_ratio:rate1h  > (14.4 * 0.001)
        and
        job:http_error_ratio:rate5m  > (14.4 * 0.001)
      )
      or
      (
        job:http_error_ratio:rate6h  > (6 * 0.001)
        and
        job:http_error_ratio:rate30m > (6 * 0.001)
      )
    )
    and
    increase(http_requests_errors_total{job="quiet-webhook"}[1h]) >= 3
  labels:
    severity: page
  annotations:
    summary: "Quiet webhook burning SLO (>=3 failures in 1h)"
    blind_spot: "By design, outages failing <=2 requests in 1h will not page; covered by async error log triage."
```

- **Resultado:** Reduz falsos alertas dentro do orçamento de ~26/mês para ~0/mês preservando mediana de ~5 minutos em quedas totais sustentadas e deixando explícito o trade-off de incidentes muito pequenos.

### Como Aplicar Passo a Passo

1. Avalie primeiro os quatro remédios do Google SRE Workbook: é possível agrupar endpoints de baixo tráfego adjacentes, adicionar sondas sintéticas seguras, habilitar retries idempotentes com backoff no cliente ou reduzir um SLO rígido demais?
2. Se nenhum remédio de sistema se aplicar, adicione um piso mínimo de contagem de falhas na janela deslizante de 1 hora (`>= 3` em ~0,01 req/s ou `>= 5` em ~0,03 req/s calibrado contra seu histórico real).
3. Faça replay dos erros históricos (e de quedas simuladas de 100%) para medir tanto a nova taxa de falsos alertas quanto o atraso mediano adicional de detecção (ex.: 2 min → 5 min).
4. Documente explicitamente no runbook e na anotação do alerta que quedas com menos de `N` falhas não acionarão plantão, e confirme com os stakeholders que esse risco é aceito.

- **Onde usar:** Serviços de baixo tráfego (~0,003–0,03 req/s em SLO 99,9%) onde tráfego sintético é inseguro ou pouco representativo, agrupar dilui a responsabilidade e a precisão do plantão está quebrada.
- **Quando evitar:** Endpoints críticos de altíssimo valor e baixíssimo volume (ex.: liquidações financeiras únicas ou chaves críticas de control plane) onde até 1 ou 2 requisições falhas representam incidente grave exigindo resposta humana imediata.
- **Verificação:** Verifique via replay que meses saudáveis produzem quase zero acionamentos, quedas sustentadas ainda disparam dentro do TTD aceitável e o runbook registra explicitamente o ponto cego de `<N` falhas.

### Trade-Offs

- **Sondas de tráfego sintético (Workbook) vs. piso mínimo de falhas no alerta (Lleg)?** Tráfego sintético detecta quedas mesmo sem usuários reais e preserva a matemática padrão do MWMB, mas testa apenas o caminho feliz sondado e adiciona risco de infraestrutura/efeitos colaterais; um piso de falhas não muda nada na produção, mas fica cego a quedas com menos de N falhas reais.
- **Piso menor de falhas (mín=2) vs. piso mais estrito (mín=3 ou mín=5)?** A 0,01 req/s, mín=2 mantém a mediana de detecção rápida (3 min) com 0,7 falso alerta/mês; mín=3 zera para 0,0 falso alerta com mediana de 5 min; mín=5 empurra a mediana para 8 min sem ganho extra em erros independentes (embora possa ajudar se erros reais vierem em pequenas rajadas).

### Erros Comuns e Anti-Padrões

- Adicionar um piso mínimo de falhas alto (ex.: `>= 10`) para silenciar alertas sem calcular quanto tempo uma queda real leva para acumular tantas requisições em um serviço quieto.
- Implantar sondas sintéticas batendo em um `/healthz` trivial em vez de exercitar o caminho real de dependências, criando ilusão de cobertura de SLO enquanto chamadas reais falham.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Demonstra a regra central de SAHP de que não existe solução grátis: todo remédio para baixo tráfego troca complexidade de sistema (sondas/agrupamento/retries), rigidez do contrato (SLO menor) ou detecção de incidentes pequenos (piso de falhas).
- **[extends] fundamentos-arq** (analyzing-architecture-risk): Transforma pontos cegos de pequenos incidentes sob guardas de falhas mínimas em um risco operacional explícito e quantificável, em vez de efeito colateral acidental da regra de alerta.

---

## 5. Cinco Armadilhas Operacionais e Auditoria de Heterogeneidade de Tráfego Entre Endpoints

- **Seção original:** Trade-offs and pitfalls & Takeaways
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/lleg-burn-rate-alert-low-traffic#operational-caveats-and-endpoint-heterogeneity

> **Em linguagem simples:** Pisos de tráfego simulados são mapas direcionais, não constantes universais: tetos de orçamento não são tetos de tempo (2% de erro leva 44 minutos para disparar), falhas reais se agrupam em rajadas, mudar o SLO desloca o piso, intervalos grossos de avaliação somam atraso e endpoints mistos (quentes e quietos) quebram templates uniformes.

### Teoria Completa e Raciocínio

Lleg enumera deliberadamente cinco trade-offs e armadilhas que determinam como os resultados da simulação se traduzem para sistemas em produção. Primeiro, o MWMB limita o orçamento de erro gasto, NÃO o tempo de relógio até a detecção: uma queda de 100% e uma taxa de erro de 2% gastam ambas cerca de 2% do orçamento mensal antes de acionar, mas a queda de 100% dispara em 1 minuto enquanto os 2% de erro esperam 44 minutos. Se os usuários percebem e escalam uma falha de 2% no checkout em 5 minutos, o orçamento de erro não é o único relógio que importa. Segundo, queimas lentas abaixo de 6× (menos de 0,6% em um SLO de 99,9%) nunca acionam plantão; dependem inteiramente da linha de ticket de 3 dias/6 horas, que Lleg não simulou e cujo comportamento de ruído precisa ser avaliado separadamente.

Terceiro, a simulação modela erros como lançamentos independentes de moeda, enquanto falhas reais em produção chegam em agrupamentos correlacionados e rajadas (regressões de deploy, timeouts de dependências, tempestades de retry, certificados expirados). Erros em rajada alteram a contagem de falsos alertas de maneiras que a simulação independente não captura — portanto, times precisam medir sobre o próprio histórico de erros antes de confiar literalmente nos pisos simulados. Quarto, os valores 14,4 e 6 e os patamares de ~900 / ~8.600 req/dia vêm especificamente do exemplo de 99,9% em 30 dias; com outras metas, os burn rates são recalculados e o piso de tráfego se desloca junto. Quinto, a simulação avaliou regras a cada 1 minuto; um intervalo de avaliação mais grosso (como 5 minutos) adiciona até esse mesmo intervalo de atraso a todos os tempos de detecção reportados.

Sintetizando os cinco experimentos, Lleg destaca uma lição prática de frota que muitos times de plataforma ignoram: como os falsos alertas desaparecem acima de ~8.600 requisições/dia (0,1 req/s), mas viram ~1 alerta por erro abaixo de ~900 requisições/dia, é indispensável auditar a razão entre o endpoint mais movimentado e o mais quieto antes de aplicar um único conjunto de regras em toda a API ou frota de microsserviços. Templates uniformes funcionam perfeitamente nos 10% de rotas mais quentes enquanto afogam o plantão em ruído vindo da cauda longa de endpoints quietos.

### Princípio e Regra

- **Calibre Regras de Alerta Contra Rajadas Reais, Relógio do Usuário e Assimetria de Endpoints:** Trate limiares simulados de burn rate apenas como diagnóstico inicial: valide contra seu próprio histórico real de erros em rajada, cheque a assimetria entre endpoints mais quentes e mais quietos, garanta intervalos de avaliação <=1 minuto para alertas rápidos e adicione regras de tempo ou ticket onde o relógio do orçamento divergir da dor do usuário. *(Sistemas reais em produção violam todas as hipóteses simplificadoras de simulação — falhas em rajada, endpoints heterogêneos, SLOs distintos e usuários impacientes — fazendo regras copiadas sem calibração falharem inevitavelmente.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Armadilha 1: O teto é sobre orçamento, não sobre tempo — queda de 100% e erro de 2% gastam ~2% do orçamento, mas 2% leva 44 minutos para disparar; se usuários percebem em minutos, orçamento não é o único relógio.
- Armadilha 2: Queimas lentas abaixo de 6× nunca acionam e precisam da linha de ticket; o autor não simulou a regra de ticket, logo seu ruído não foi medido.
- Armadilha 3: A simulação usa erros independentes, enquanto falhas reais se agrupam; meça seu próprio histórico de erros antes de confiar nos pisos simulados.
- Armadilha 4: Constantes 14,4 e 6 vêm do exemplo de 99,9%; outras metas de SLO recalculam os burn rates a partir dos percentuais de orçamento e deslocam o piso de tráfego.
- Armadilha 5: Avaliação feita uma vez por minuto; um intervalo mais grosso soma até esse mesmo atraso a todo tempo de detecção.
- Lição de heterogeneidade: falsos alertas sumiram acima de ~8.600 req/dia (0,1 req/s) vs ~1 alerta por falha abaixo de ~900 req/dia, portanto verifique a razão entre o endpoint mais movimentado e o mais quieto antes de usar um único conjunto de regras para tudo.

**O que inferimos para engenharia:**
- Como erros em rajada aumentam a chance de ocorrerem 3+ falhas na mesma hora mesmo quando a taxa mensal é 0,1%, um piso de mínimo 3 calibrado em erros independentes ainda pode gerar falsos alertas residuais em tráfego real com rajadas — tornando obrigatório o replay de 30–90 dias de histórico antes de fechar o valor do piso.
- Segmentar endpoints por volume (ex.: Camada A ≥0,1 req/s recebe MWMB por endpoint; Camada B <0,1 req/s recebe MWMB agrupado por serviço ou sondas sintéticas + piso de falhas) escala de forma limpa em catálogos grandes de APIs.

*A matriz de política de alertas por faixa de endpoint abaixo é um blueprint original traduzindo as cinco armadilhas e a lição de razão entre endpoints de Lleg em um padrão de governança para produção.*

### Exemplo Prático (Exemplo Criado para Ensino): Política de Alertas em Camadas para APIs com Tráfego Assimétrico

- **Cenário:** Um API gateway de e-commerce atende 50 endpoints que variam de 120 req/s (`/catalog`) até 0,004 req/s (`/tax-exemption-upload`), com uma assimetria de 1.000× a 30.000× entre o mais movimentado e o mais quieto.
- **Implementação:** Classifique as rotas pelo tráfego na hora mais quieta (p05) e pelo relógio de impacto do usuário antes de gerar regras Prometheus via IaC, exigindo intervalos de avaliação de 1m e validação por replay histórico.

```text
ENDPOINT ALERTING TIERS (99.9% 30d SLO, eval_interval = 1m):
------------------------------------------------------------------------------
Tier 1 (p05 >= 0.1 req/s | >=8,640/day):  Per-endpoint standard MWMB (14.4x/6x)
                                          + 3d/6h 1x ticket row
                                          + fast symptom alert if 44m @ 2% is too slow

Tier 2 (0.01 - 0.1 req/s | 864-8,640/d):  Group sibling endpoints into domain SLO OR
                                          MWMB + replay-calibrated min_failures guard
                                          (verified on 60d real clustered error history)

Tier 3 (p05 < 0.01 req/s | <864/day):     NEVER bare per-endpoint MWMB.
                                          Use domain-level grouped SLO + synthetic
                                          canary probes (if critical) OR ticket-only.
```

- **Resultado:** Elimina tempestades de alertas na cauda longa dos 50 endpoints do gateway, preservando plantão rápido com teto de orçamento nas rotas de alto volume e cobertura explícita nos caminhos críticos quietos.

### Como Aplicar Passo a Passo

1. Meça a razão de tráfego entre o endpoint mais movimentado e o mais quieto em todo o serviço ou API gateway usando percentis de horas quietas, não apenas picos ou totais diários.
2. Faça replay das regras MWMB candidatas (incluindo a linha de ticket 3d/6h a 1×) sobre 30–90 dias de métricas reais de produção para capturar rajadas correlacionadas de falha.
3. Audite as expectativas de detecção do usuário: se esperar 44 minutos diante de 2% de erro for inaceitável para um fluxo crítico, complemente o burn rate com uma regra mais sensível ou SLO mais estrito.
4. Recalcule burn rates e pisos de tráfego sempre que mudar metas de SLO (ex.: 99,5% vs. 99,9% vs. 99,99%) e mantenha intervalos de avaliação <=1 minuto para evitar atraso oculto de detecção.

- **Onde usar:** API gateways com múltiplos endpoints, geradores de SLO-as-code em nível de plataforma, revisões SRE de alertas e migrações de observabilidade.
- **Quando evitar:** Pipelines de endpoint único de alto volume com tráfego homogêneo e constante onde não existem rotas quietas de cauda longa.
- **Verificação:** Confirme que toda regra de plantão gerada passa por replay histórico de 60 dias com taxa aceitável de falsos alertas, inclui linha de ticket para queimas <6× e roda com intervalo de avaliação <=1 minuto.

### Trade-Offs

- **Template uniforme de SLO da plataforma vs. políticas de alerta por faixa de tráfego?** Templates uniformes minimizam código de configuração no início, mas assim que o tráfego entre endpoints varia >100×, rotas quietas geram falsos alertas constantes que destroem a confiança em toda a plataforma de alertas.
- **Intervalo de avaliação de 1 minuto vs. 5 minutos para economizar carga de consulta no TSDB?** Intervalos mais grossos economizam CPU/custo no monitoramento, mas somam diretamente até um intervalo inteiro (até 5 minutos) de atraso cego a toda queda grave — multiplicando a latência de detecção em quedas de 100%.

### Erros Comuns e Anti-Padrões

- Copiar cegamente os números de piso de tráfego de 99,9% (~900 e ~8.600 req/dia) para um serviço com SLO de 99,99% ou 99,5% sem recalcular a contagem discreta de falhas.
- Assumir que resultados de simulação com erros independentes garantem zero falsos alertas em produção sem verificar falhas reais em rajada/agrupadas.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (a-pragmatic-approach): Confirma o princípio do PRAG de questionar premissas e medir o contexto real em vez de tratar receitas canônicas de livros como leis universais.
- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Adiciona guardrails operacionais concretos de 2026 à orientação de governança do FSA2: fitness functions de confiabilidade precisam considerar assimetria de tráfego entre endpoints, agrupamento de erros e cadência de avaliação.

---

## Diagramas e Modelos Visuais

### Figure 1 (Two-Window Decision & Reset Dynamics) — Lógica MWMB de Duas Janelas e a Cauda de Reset de 34 Minutos em Quedas de 5 Minutos

- **O que mostra:** Acima: a decisão minuto a minuto (OR de ANDs) combinando Linha 1 (1h & 5m > 14,4×, 2% orçamento) e Linha 2 (6h & 30m > 6×, 5% orçamento), com Linha 3 (3d & 6h > 1×) indo para ticket. Abaixo: tempo total de alerta simulado após quedas totais de 1 min e 5 min comparando MWMB vs. LONG.
- **Como ler:** Siga as taxas de erro por minuto da esquerda para a direita nas Linhas 1 e 2; tanto a janela longa ('o dano importa') quanto a curta de 1/12 ('ainda está acontecendo') precisam disparar para a linha acionar plantão. Depois compare as linhas do tempo abaixo para ver por que uma queda total de 5 minutos cruza o limiar de 6h da Linha 2 (1,4% > 0,6%) e persiste por 34 minutos.
- **Insight central:** A janela curta reduz uma oscilação de 1 minuto de 60 para 5 minutos, mas qualquer queda total de 5 minutos ativa a Linha 2 (6h/30m) e mantém o plantão ativo por 34 minutos até a janela de 30 minutos esvaziar.

```text
EVALUATED EVERY 1 MINUTE (99.9% / 30d SLO -> 0.1% error budget)

  [Row 1: Fast Burn (2% budget)]  1h > 1.44%  AND   5m > 1.44%  ---\
                                   (matters)       (still on)       |--> [ PAGE ON-CALL ]
  [Row 2: Med Burn  (5% budget)]  6h > 0.60%  AND  30m > 0.60%  ---/
  [Row 3: Slow Burn (ticket)   ]  3d > 0.10%  AND   6h > 0.10%  ------> [ OPEN TICKET  ]

POST-RECOVERY RESET DURATION (100% Outage @ 1,000 req/s):
  1-min blip  : MWMB [=====] 5m              vs. LONG [====================] 60m
  5-min outage: MWMB [=============] 34m*    vs. LONG [================================] 362m
                *5m failure = 1.4% of 6h (>0.6% Row 2) -> waits for 30m short window to drain
```

### Figure 2 (Low-Traffic Precision Cliff & Failure-Floor Trade-Off) — O Penhasco de Precisão de 10× em Baixo Tráfego e o Trade-Off do Piso Mínimo de Falhas

- **O que mostra:** Acima: falsos acionamentos MWMB/mês simulados em 24 meses vs. requisições com falha/mês em um serviço operando exatamente no SLO de 99,9% (0,1% de erro) de 0,003 a 100 req/s. Abaixo: efeito do piso mínimo de falhas em 1h de Lleg a 0,01 req/s sobre falsos alertas vs. latência de detecção de queda real.
- **Como ler:** Leia as linhas de cima para baixo conforme o tráfego cresce: compare falhas/mês com acionamentos MWMB/mês para ver a queda abrupta de 10× entre 0,01 req/s (25,8 alertas para 26 erros) e 0,1 req/s (0,0 alerta para 261 erros). Depois leia o bloco inferior para comparar a eliminação de falsos alertas contra o atraso adicional na detecção de queda.
- **Insight central:** A detecção de quedas reais segue rápida (1–4 min) em qualquer volume, mas a precisão colapsa de 0 falsos alertas em ≥8.640 req/dia para 1 alerta por erro em ≤864 req/dia porque 1 erro em ~36 req/hora equivale a 2,8% (>1,44%).

```text
ON-SLO SERVICE (True Error Rate = 0.1% | 24 Simulated Months)
Traffic       Req/Day     Fails/Mo   MWMB Pages/Mo              Ratio   100% Outage Med.
----------------------------------------------------------------------------------------
0.003 req/s       260            7 | #######  7.0               1.00/err   4 min
0.01  req/s       864           26 | ######################### 25.8  0.99/err   2 min  <-- 1/36 = 2.8% > 1.44%
0.03  req/s     2,592           78 | #########  9.2             0.12/err   1 min  <-- needs 2 close fails
0.1   req/s     8,640          261 | .  0.0                     0.00/err   1 min  <-- needs 6 fails/1h (SAFE)
1.0   req/s    86,400        2,585 | .  0.0                     0.00/err   1 min
100   req/s 8,640,000      259,060 | .  0.0                     0.00/err   1 min

ALERT-ONLY HEURISTIC @ 0.01 req/s (Min Failures in Trailing 1h):
  none  -> 25.9 false pages/mo | 2 min real outage med.
  min=2 ->  0.7 false pages/mo | 3 min real outage med.
  min=3 ->  0.0 false pages/mo | 5 min real outage med. (blind to <=2-req outages)
  min=5 ->  0.0 false pages/mo | 8 min real outage med. (blind to <=4-req outages)
```

## Comparação de Estratégias de Plantão de SLO em Alto e Baixo Tráfego (SLO 99,9% / 30d)

| Dimensão | TEN (10m >= 0,1% SLO) | LONG (1h/6h, Sem Janela Curta) | MWMB (Workbook 1h/5m + 6h/30m) | MWMB + Piso Mínimo de Falhas (ex.: >=3 em 1h) |
| --- | --- | --- | --- | --- |
| Teto de perda de orçamento a 1.000 req/s | Sem teto estável / dispara no menor ruído | Limitado (~2% Linha 1 / ~5% Linha 2) | Limitado (~2,04–2,31% Linha 1 / ~5,02–5,03% Linha 2) | Limitado (~2% / ~5% em alto tráfego; levemente maior em tráfego mínimo) |
| Duração do alerta após queda total de 1m / 5m | Curta, mas afogada em ruído | 60 min (queda 1m) / 362 min (queda 5m) | 5 min (queda 1m) / 34 min (queda 5m via Linha 2) | Igual ao MWMB após atingir o piso (5m / 34m em alto tráfego) |
| Falsos alertas/mês a 0,01 req/s (864/dia, no SLO) | 25,7 alertas/mês (~1 por erro) | Alto (~1 por erro + cauda longa de reset) | 25,8 alertas/mês (para 26 erros — precisão colapsa) | 0,0 alertas/mês (com mín=3) ou 0,7/mês (com mín=2) |
| Falsos alertas/mês a 0,1–100 req/s (no SLO) | 244,8 a 3.072 alertas/mês (precisão inutilizável) | 0,0 alertas/mês (precisão limpa, reset ruim) | 0,0 alertas/mês (precisão limpa e reset rápido) | 0,0 alertas/mês (guarda não interfere em alto volume) |
| Mediana TTD em queda 100% (0,01 req/s) e ponto cego | Rápido, mas afogado em fadiga crônica de alertas | ~2 min; alerta sobrevive 1h após blip de 1m e 6h após queda de 5m | 2 min; precisão inutilizável abaixo de ~900–2.600 req/dia; perde queimas <6× sem ticket | 5 min (com mín=3); silencioso em quedas pequenas com <=2 falhas antes de usuários desistirem |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-10-22): Adiciona limiares quantitativos concretos de 2026 à governança de fitness functions de confiabilidade do FSA2: alertas multi-janela padrão de burn rate do Google SRE só atingem precisão limpa acima de ~8.640 req/dia (0,1 req/s) em um SLO de 99,9% e degradam para ~1 alerta por erro abaixo de ~900 req/dia, exigindo auditoria de assimetria de tráfego antes de padronizar.
- **[CONFIRMS] arch-hard-parts#service-granularity** (2026-10-22): Confirma o alerta do SAHP sobre granularidade excessivamente fragmentada de microsserviços sob a ótica de observabilidade: dividir tráfego entre serviços pequenos demais derruba o volume por serviço abaixo do piso de ~900–8.640 req/dia onde o plantão por burn rate perde precisão estatística e obriga o time a reagrupar alertas ou injetar tráfego sintético.
- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-10-22): Confirma a disciplina do PRAG de testar premissas e casos de borda com pequenas simulações em vez de copiar padrões da indústria cegamente — revelando a transição de 151 minutos em 1,44% exatos, a permanência de 34 minutos em quedas de 5 minutos, queimas silenciosas de 17%/dia abaixo de 6× e o penhasco de precisão de 10× em baixo tráfego.
- **[CONFIRMS] philosophy-design#decide-what-matters** (2026-10-22): Confirma o princípio de Ousterhout de separar sinal de ruído: acordar engenheiros 26 vezes/mês por 26 erros dentro do orçamento destrói o sinal do plantão, enquanto segmentação por piso de tráfego ou guardas documentadas de falhas mínimas concentram a atenção humana em incidentes reais.
