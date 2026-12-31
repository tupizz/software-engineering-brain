# ART-18 · Medindo a Diferença no Nível de Interferência entre Duas Estratégias de Randomização em Experimentos Online

> Como a Booking.com usou um desenho fatorial 2×2 simultâneo e neutro em custo com o Teorema 1 para provar que a randomização por cookies e dispositivos móveis sofre ~2 p.p. a mais de viés de interferência para cima do que a randomização por consulta de busca — sem sacrificar poder estatístico com clusterização.

- **Autor / Organização:** Aurelius Zilko, Edoardo Guarnerio · Booking.com
- **Publicado em:** 2026-12-17
- **Trilha:** IA Aplicada e Experimentação
- **Fonte Original:** https://booking.ai/measuring-the-difference-in-interference-level-between-two-online-experiment-randomization-5edfbc355e3f
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/booking-experiment-interference-randomization
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 10/13 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Marketplaces online que conduzem experimentos de precificação ou ranqueamento enfrentam violações persistentes da premissa SUTVA quando o mesmo usuário é exposto tanto ao controle quanto ao teste — seja limpando cookies, trocando entre web desktop e aplicativos móveis ou usando múltiplas contas em unidades tradicionais, seja fazendo múltiplas buscas em divisões por consulta de busca. A randomização por clusters mitiga a interferência apenas reduzindo drasticamente o tamanho efetivo da amostra, inflando a variância e adicionando manutenção complexa de modelagem, enquanto medir o viés absoluto real de interferência é impossível sem identidade universal do usuário e ausência de efeitos de rede.
- **Público-alvo:** Engenheiros de plataformas de experimentação, cientistas de dados aplicados, líderes de ML em precificação/ranqueamento e engenheiros de produto projetando pipelines confiáveis de avaliação A/B online em marketplaces digitais multidispositivo.
- **Argumento central:** Em vez de tentar estimar o viés absoluto de interferência (impossível em marketplaces digitais) ou pagar a perda de poder estatístico da clusterização, times podem rodar duas estratégias de randomização de poder semelhante frente a frente com tratamentos idênticos e neutros em custo de acréscimo/desconto de preço e aplicar o Teorema 1 (`sign(OU_k - OU_l) = sign(I_k - I_l)`): a estratégia que exibir um uplift relativo observado maior está, na verdade, sofrendo um viés de interferência entre braços maior.
- **Progressão:** O artigo contextualiza violações de SUTVA entre dispositivos e múltiplas buscas junto a restrições legais de precificação e trade-offs de clusterização; apresenta o desenho fatorial 2×2 simultâneo de acréscimo/desconto da Booking.com (Tabela 1); demonstra o Teorema 1 ligando a diferença de uplift observado diretamente à diferença de interferência; propõe uma alternativa em switchback adaptado que relaxa simultaneidade e aditividade; relata duas medições replicadas em produção revelando uma diferença consistente e estatisticamente significativa de ~2 p.p. (Figura 2); e conclui com os limites fundamentais da medição absoluta de interferência e por que a randomização por consulta de busca vence em viés e experiência do usuário.

### Como Explicar para Humanos

Imagine descobrir qual de dois critérios de divisão em teste A/B vaza menos quando compradores caçam preços menores. Não dá para contar cada comprador que vazou porque as pessoas trocam de celular, notebook e aba anônima — além de conversar com acompanhantes de viagem. Então a Booking.com rodou as duas divisões ao mesmo tempo com testes idênticos de +2% de acréscimo vs. -2% de desconto. Sempre que alguém vê os dois preços por vazamento entre braços, ignora o preço mais caro e reserva pelo mais barato, inflando artificialmente o ganho aparente. Por isso, de forma contraintuitiva, a unidade de randomização com o uplift observado *maior* (~2 p.p. acima em cookies/dispositivos frente a consultas de busca, confirmado duas vezes) é na verdade a que *mais vaza*.

### Como Operacionalizar em LLMs

Ao avaliar ou escolher unidades de randomização para experimentos A/B online sujeitos a vazamento entre braços (precificação, ranqueamento, promoções, busca em marketplace), nunca trate um uplift observado maior como prova de qualidade superior da randomização. Aplique o protocolo de interferência relativa da Booking.com: coloque duas unidades candidatas de poder estatístico semelhante frente a frente usando tratamentos idênticos e neutros em custo de acréscimo/desconto (calibrando cada experimento na metade de um desconto típico para que o desconto duplo seja realista), de forma simultânea (assumindo independência e aditividade) ou via switchback adaptado (se a sazonalidade for bem corrigida). Use o Teorema 1 (`OU_k - OU_l > 0 <=> I_k > I_l`) para diagnosticar qual unidade vaza mais, replique a execução ao menos uma vez contra falsas descobertas e reconheça que a interferência absoluta real `I_k` segue não identificável devido à fragmentação de identidade e efeitos de transbordamento/rede entre usuários.

## Princípios Centrais

- **Meça Interferência Relativa Quando o Viés Absoluto É Inobservável:** Em marketplaces digitais onde identidade universal multidispositivo e ausência de efeitos de rede são inatingíveis, compare duas unidades de randomização de poder semelhante frente a frente em vez de tentar estimar o viés absoluto de interferência.
- **Uplift Observado Maior Pode Sinalizar Maior Viés de Canibalização:** Sob tratamentos idênticos de acréscimo/desconto, a exposição cruzada desloca conversões do Controle para o Teste (`OU_k = (TU + 2I_k) / (C - I_k)`), logo um uplift observado maior indica mais interferência, não um efeito real mais forte.
- **Escolha uma Unidade com Menos Vazamento Antes de Pagar o Custo da Clusterização:** A randomização por clusters reduz o tamanho efetivo da amostra, infla a variância e exige manutenção de modelos de cluster; selecionar empiricamente uma unidade mais limpa de poder equivalente preserva o poder estatístico e melhora a consistência do produto.
- **Calibre a Dose do Tratamento, Relaxe Premissas Explicitamente e Reteste:** Mantenha sondas de experimento duplo neutras em custo e realistas (como metade de um desconto típico para que o desconto duplo iguale uma oferta normal), recorra a switchbacks corrigidos para sazonalidade se a independência simultânea falhar e replique a medição contra falsas descobertas.

---

## 1. Violações de SUTVA, Trade-offs de Unidades de Randomização e o Reenquadramento de Interferência Relativa da Booking.com

- **Seção original:** Introduction (SUTVA Violations, Randomization Units & Clustering Trade-offs)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/booking-experiment-interference-randomization#sutva-interference-reframing

> **Em linguagem simples:** Toda unidade prática de randomização online vaza: cookies e dispositivos móveis dividem a mesma pessoa entre navegadores, celulares e contas, enquanto divisões por consulta de busca expõem quem pesquisa várias vezes aos dois braços. Em vez de pagar o custo alto de poder estatístico e manutenção da clusterização, a Booking.com reenquadrou o problema para comparar duas unidades de poder semelhante frente a frente quanto ao viés relativo de interferência.

### Teoria Completa e Raciocínio

Manter uma experiência consistente para o usuário em experimentos online é ao mesmo tempo um requisito de produto e um pilar estatístico. Unidades tradicionais de randomização — cookies web (para atividades em desktop), identificadores de dispositivos móveis (para aplicativos em smartphones) ou contas — quebram a consistência sempre que usuários limpam cookies, alternam entre web desktop e app móvel ou usam múltiplas contas. Além de prejudicar a UX (como ver preços diferentes para o mesmo hotel no notebook e no celular), a exposição cruzada permite que um mesmo usuário veja Controle e Teste ao mesmo tempo. Isso viola diretamente a premissa SUTVA (Stable Unit Treatment Value Assumption), introduzindo interferência entre braços e enviesando o efeito estimado do tratamento.

Para contornar a fragmentação de identidade e riscos regulatórios, times de experimentação na indústria passaram a adotar unidades mais complexas como a divisão por consulta de busca — especialmente em ranqueamento e precificação, onde surgem preocupações legais sobre exibir preços diferentes para o mesmo produto a usuários distintos. Contudo, a randomização por consulta de busca não elimina violações de SUTVA; ela apenas abre outro caminho de interferência, pois um usuário que realiza múltiplas buscas ainda pode cair nos dois braços.

A solução clássica e intuitiva contra interferência é a clusterização das unidades de randomização — agrupar unidades correlacionadas em clusters mais amplos antes de sortear o tratamento. A Booking.com aponta dois custos severos dessa abordagem: (1) perda de poder estatístico causada pela redução do tamanho efetivo da amostra e aumento da variância, e (2) complexidade contínua de desenvolvimento e manutenção da própria modelagem de clusters.

Em vez de tentar estimar e corrigir o viés absoluto de interferência de uma única unidade ou aceitar o baixo poder dos clusters, a Booking.com muda a lente: parte de duas estratégias de randomização com poder estatístico semelhante e mede diretamente a *diferença* no viés de interferência entre elas. Quantificar qual unidade de mesmo poder vaza menos transforma um debate estatístico abstrato em uma decisão empírica de produto e plataforma.

### Princípio e Regra

- **Compare Unidades de Poder Equivalente Antes de Aceitar a Perda da Clusterização:** Quando duas unidades candidatas de randomização têm poder estatístico comparável, meça empiricamente a diferença relativa de interferência entre elas antes de investir em clusterização que degrada o poder. *(A medição relativa frente a frente preserva o poder experimental completo e evita a manutenção de modelos de cluster, ainda identificando a unidade com menor viés e melhor UX.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Unidades simples (cookies, dispositivos móveis, contas) sofrem inconsistência quando usuários limpam cookies, trocam de dispositivo ou usam múltiplas contas, expondo o mesmo usuário a controle e teste, violando SUTVA e enviesando efeitos estimados.
- A Nota de Rodapé 1 esclarece: cookies cobrem atividades web (desktop) e dispositivos móveis cobrem aplicativos (smartphones).
- A randomização por consulta de busca ganhou popularidade em ranqueamento e precificação, inclusive por preocupações legais sobre exibir preços diferentes para o mesmo produto a usuários distintos — mas cria outro caminho de interferência quando usuários fazem múltiplas buscas.
- Clusterizar unidades de randomização reduz o poder estatístico (menor tamanho efetivo de amostra e maior variância) e adiciona custo de desenvolvimento e manutenção da modelagem de clusters.
- Abordagem da Booking.com: em vez de estimar e corrigir o viés absoluto de interferência de um único tipo de unidade, comparar e medir duas estratégias de randomização com poder estatístico semelhante quanto ao viés de interferência de cada uma.

**O que inferimos para engenharia:**
- Qual unidade vaza menos depende fortemente do domínio e do comportamento: em marketplaces de viagens e hospedagem (compra de alta consideração, comparação multidispositivo entre desktop e app móvel para as mesmas datas/destino), a troca de dispositivo pode superar a troca de busca — enquanto em apps de compra por impulso em dispositivo único o resultado pode se inverter. Isso torna a medição empírica obrigatória em vez de assumir um vencedor universal.
- A vantagem legal da randomização por consulta de busca em precificação decorre de vincular o preço aos atributos da consulta (ex.: destino/datas/contexto da busca) em vez de discriminar indivíduos diferentes na mesma consulta.

*A rubrica de seleção de unidade abaixo é uma síntese original operacionalizando os critérios de SUTVA, conformidade legal, UX e poder estatístico da Booking.com antes de rodar um teste de interferência relativa.*

### Exemplo Prático (Exemplo Criado para Ensino): Auditoria Pré-Experimento de Unidades de Randomização em um Marketplace Multidispositivo

- **Cenário:** Um time de plataforma de experimentação em viagens ou e-commerce quer rodar testes A/B de preço em web desktop e apps iOS/Android. Produto prefere split por cookie/dispositivo; Jurídico aponta riscos de consistência de preço; Ciência de Dados propõe clusterização geográfica.
- **Implementação:** Antes de adotar clusterização geográfica, audite as unidades candidatas em quatro dimensões: caminhos de vazamento, consistência legal/UX de preço, poder estatístico efetivo (MDE) e custo de manutenção. Selecione duas unidades de poder semelhante (cookies/dispositivos vs. chave de consulta de busca) para uma sonda de interferência relativa frente a frente.

```text
RANDOMIZATION UNIT CANDIDATE AUDIT:
1. Cookies (web) + Mobile Device IDs (app)
   - Leakage path : cookie clears, desktop<->app switching, multi-account
   - Power / Cost : High power, low maintenance
   - Legal / UX   : Different users see different prices for same query
2. Search Query Key (e.g., hash(query_params + salt))
   - Leakage path : user submits multiple distinct queries
   - Power / Cost : Similar high power, moderate key-normalization cost
   - Legal / UX   : Consistent price per identical search query
3. Geo / Inventory Clusters
   - Leakage path : Minimal cross-cluster leakage
   - Power / Cost : LOW power (high variance, small effective N) + high modeling cost
DECISION -> Hold off on (3); run head-to-head relative interference test: (1) vs (2).
```

- **Resultado:** Evita perda prematura de velocidade experimental com clusterização e estrutura um teste objetivo de alto poder para escolher entre as duas unidades viáveis.

### Como Aplicar Passo a Passo

1. Mapeie todos os caminhos concretos de vazamento SUTVA para cada unidade candidata (limpeza de cookies, troca web↔app, múltiplas contas, buscas repetidas).
2. Verifique invariantes legais e de UX (por exemplo, se exibir preços diferentes a dois usuários para o mesmo produto/busca gera risco regulatório ou de confiança).
3. Confirme que as duas unidades finalistas oferecem poder estatístico comparável antes de comparar seus níveis de interferência.
4. Adie a randomização por clusters, a menos que nenhuma unidade de alto poder tenha vazamento aceitável ou que efeitos de rede entre usuários dominem.

- **Onde usar:** Marketplaces bilaterais, plataformas de viagens/reservas, precificação em e-commerce, ranqueamento de busca e produtos multidispositivo com testes A/B contínuos.
- **Quando evitar:** Fluxos B2B SaaS estritamente autenticados em que um único ID de conta/tenant é obrigatório em todos os dispositivos e não há comparação de preços entre contas.
- **Verificação:** Confirme que ambas as estratégias finalistas estão instrumentadas de forma limpa em web (cookies) e app (dispositivos móveis) vs. chaves de busca, com tamanhos de amostra diários e efeito mínimo detectável (MDE) comparáveis.

### Trade-Offs

- **Comparação relativa de unidades vs. randomização por clusters?** A comparação relativa mantém alto poder estatístico e evita construir/manter modelos de cluster, ao custo de aceitar a interferência residual da unidade vencedora; a clusterização reduz mais o vazamento apenas sacrificando drasticamente o tamanho efetivo da amostra e a cadência de experimentos.
- **Cookies/dispositivos móveis vs. randomização por consulta de busca?** Cookies/dispositivos móveis são triviais de implementar, mas se fragmentam quando usuários trocam de aparelho ou limpam cookies e podem exibir preços distintos a pessoas diferentes; divisões por consulta de busca alinham-se melhor às normas legais de preço e consistência multidispositivo na mesma busca, porém expõem a múltiplos braços quem varia os parâmetros de pesquisa.

### Erros Comuns e Anti-Padrões

- Adotar clusterização por padrão sem antes testar se uma unidade alternativa de poder equivalente já reduz substancialmente a interferência.
- Assumir que randomização por usuário/cookie é automaticamente 'mais limpa' que por consulta de busca em marketplaces multidispositivo de alta consideração sem medir o vazamento entre dispositivos.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Exemplifica análise quantitativa de trade-offs: avaliar poder estatístico, custo de manutenção de modelagem, restrições legais de preço e consistência de UX em vez de buscar uma 'melhor prática' inexistente.
- **[extends] ai-engineering** (evaluation-methodology): Estende o design de avaliação de métricas offline para seleção causal de unidade de randomização online, onde violações de SUTVA distorcem silenciosamente os ganhos observados.

---

## 2. O Desenho Fatorial 2×2 Simultâneo Neutro em Custo e a Prova do Teorema 1

- **Seção original:** ## The Methodology & ### Theorem 1 (Proof)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/booking-experiment-interference-randomization#factorial-design-and-theorem-one

> **Em linguagem simples:** Rode ambas as estratégias de randomização simultaneamente com tratamentos simétricos idênticos de preço (ex.: +2% de acréscimo no Controle vs. -2% de desconto no Teste). Quando usuários vazam entre braços, abandonam o preço majorado e compram no descontado — duplicando o viés — de modo que o Teorema 1 prova algebricamente que o experimento com o uplift relativo observado *maior* tem garantidamente o nível de interferência *maior*.

### Teoria Completa e Raciocínio

O protocolo de medição da Booking.com executa dois experimentos independentes de precificação simultaneamente: o Experimento 1 divide por consulta de busca e o Experimento 2 divide por cookies tradicionais (web desktop) e dispositivos móveis (apps em smartphones). Ambos aplicam exatamente os mesmos ajustes simétricos de preço — um acréscimo (markup) no Controle (ilustrado como `+2%`) e um desconto (markdown) no Teste/Tratamento (ilustrado como `-2%`). A simetria torna a medição neutra em custo na média. Todo usuário elegível entra nos dois experimentos de forma ortogonal, formando uma grade fatorial 2×2 (Tabela 1). Como os tratamentos de preço são aditivos, quem cai no Controle de ambos vê `+2% + 2% = +4%`, células mistas Controle/Teste se anulam em `0%` e quem cai no Teste de ambos recebe um desconto duplo (`-2% - 2% = -4%`). A Nota de Rodapé 2 traz uma calibração prática essencial: configure o tratamento de cada experimento como *metade* de um desconto típico, para que o desconto duplo represente apenas uma oferta normal de produção.

Avaliar cada experimento marginalmente (os resumos em verde na Tabela 1: `Avg.~ +2%` no Controle vs. `Avg.~ -2%` no Teste para o Experimento 1, e igualmente `Avg.~ +2%` vs. `Avg.~ -2%` para o Experimento 2) isola como cada estratégia de randomização responde à mesma elasticidade-preço subjacente. Sob a hipótese nula de que ambas têm o mesmo nível de interferência, os dois experimentos devem apresentar o mesmo uplift relativo observado em transações.

O Teorema 1 formaliza a relação exata entre o uplift relativo observado `OU_k` e a interferência em transações `I_k` do Experimento `k`: `sign(OU_k - OU_l) = sign(I_k - I_l)`, ou seja, sem perda de generalidade, `OU_k - OU_l > 0` se e somente se `I_k > I_l`. Por que mais interferência infla o uplift observado? Quando um usuário vê tanto o Controle (`+2%`) quanto o Teste (`-2%`), ele racionalmente rejeita o preço maior e compra no braço com desconto, deslocando `I_k` transações *para fora* do Controle e *para dentro* do Teste.

A demonstração algébrica é enxuta e exata. Seja `n_k` o número de unidades visitantes do Experimento `k`, `C_k` o número de transações por unidade antes da interferência `I_k` no grupo Controle e `TU_k` o uplift verdadeiro por unidade do tratamento. Como os dois experimentos são independentes e têm tratamentos idênticos, as bases e ganhos agregados coincidem: `n_k * C_k = n_l * C_l = C` e `n_k * TU_k = n_l * TU_l = TU`. Após `I_k` transações vazarem do Controle para o Teste, as transações observadas no Controle caem para `C - I_k` e no Teste sobem para `C + TU + I_k`, gerando diferença absoluta `(C + TU + I_k) - (C - I_k) = TU + 2*I_k` e uplift relativo observado `OU_k = (TU + 2*I_k) / (C - I_k)`. Subtraindo o Experimento `l` do Experimento `k`, obtém-se: `OU_k - OU_l = (I_k - I_l) * (2*C + TU) / [(C - I_k) * (C - I_l)]`. Como `C > I_k` para ambos `k, l` (a interferência não supera as transações do Controle) e `2*C + TU` só pode ser positivo, o fator multiplicador é estritamente positivo — completando a prova [QED].

### Princípio e Regra

- **Use Sondas Simétricas de Incentivo para Transformar Vazamento em Sinal Direcional:** Execute tratamentos simétricos idênticos de acréscimo/desconto de forma ortogonal em duas unidades de randomização para que a arbitragem entre braços se traduza monotonicamente em `OU_k - OU_l > 0 <=> I_k > I_l`. *(A precificação simétrica neutra em custo maximiza o contraste comportamental (tornando o vazamento fácil de detectar) enquanto mantém iguais as bases `C` e o ganho real `TU` para que se cancelem na comparação de sinal.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Dois experimentos independentes rodam simultaneamente: Exp 1 com randomização por consulta de busca e Exp 2 com randomização por cookies e dispositivos móveis.
- O Controle recebe acréscimo de preço e o Tratamento recebe desconto de preço na mesma magnitude para neutralidade de custo (ilustrado na Tabela 1 como Controle +2% e Teste -2%).
- Os tratamentos de preço são aditivos: as combinações na Tabela 1 são `+2%+2% = +4%`, `+2%-2% = 0%`, `-2%+2% = 0%` e `-2%-2% = -4%` (desconto duplo), enquanto os resumos marginais em verde de ambos os experimentos são `Avg.~ +2%` (Controle) vs. `Avg.~ -2%` (Teste).
- Nota de Rodapé 2: na prática, o tratamento de cada experimento pode ser metade de um desconto típico, para que o desconto duplo represente um tratamento típico.
- Teorema 1: `sign(OU_k - OU_l) = sign(I_k - I_l)`, isto é, `OU_k - OU_l > 0` se e somente se `I_k > I_l`.
- Equações exatas da prova: `n_k*C_k = n_l*C_l = C`, `n_k*TU_k = n_l*TU_l = TU`, `OU_k = (TU + 2*I_k) / (C - I_k)` e `OU_k - OU_l = (I_k - I_l)*(2*C + TU) / [(C - I_k)*(C - I_l)]`, observando `C > I_k` para `k,l` e que `2*C + TU` só pode ser positivo.

**O que inferimos para engenharia:**
- Como `I_k` aparece multiplicado por `2` no numerador (`TU + 2I_k`) E subtrai do denominador (`C - I_k`), a interferência cria uma distorção superlinear para cima no uplift relativo — explicando por que mesmo um vazamento moderado gera uma miragem de vários pontos percentuais em testes de preço.
- Ao estender esse desenho além de precificação para features não monetárias (como ranqueamento ou UI), a direção de sinal do Teorema 1 exige preferência monotônica clara do usuário pelo Tratamento sobre o Controle (para que expostos a ambos migrem conversões do Controle para o Teste em vez de abandonar ambos por desconfiança).

*O trecho em Python abaixo é um exemplo prático original simulando exatamente a álgebra do Teorema 1 e a lógica ortogonal 2×2 da Booking.com.*

### Exemplo Prático (Exemplo Criado para Ensino): Simulando o Teorema 1: Por Que +2 p.p. a Mais no Uplift Observado Expõe Maior Vazamento

- **Cenário:** Dois experimentos ortogonais compartilham a mesma base real de transações `C = 100.000` e o mesmo uplift verdadeiro `TU = 6.000` (+6,0% real). O Experimento 1 (Buscas) vaza `I_1 = 500` transações do Controle para o Teste; o Experimento 2 (Cookies/Dispositivos Móveis) vaza `I_2 = 1.450` transações.
- **Implementação:** Aplique a fórmula exata da Booking.com `OU_k = (TU + 2*I_k) / (C - I_k)` e verifique tanto a diferença observada de ~2 p.p. quanto a identidade fechada `OU_2 - OU_1 = (I_2 - I_1)*(2*C + TU) / ((C - I_2)*(C - I_1))`.

```text
C, TU = 100_000, 6_000        # True baseline & true uplift (+6.00%)
I_query, I_cookie = 500, 1450 # Cross-arm leaked transactions (unknown in prod)

def observed_uplift(C, TU, I):
    return (TU + 2 * I) / (C - I)

ou_query  = observed_uplift(C, TU, I_query)   # 0.07035 (+7.04%)
ou_cookie = observed_uplift(C, TU, I_cookie)  # 0.09031 (+9.03%)
diff_direct  = ou_cookie - ou_query           # +0.01996 (~+2.00 pp)
diff_theorem = ((I_cookie - I_query) * (2 * C + TU)) / ((C - I_cookie) * (C - I_query))
assert abs(diff_direct - diff_theorem) < 1e-12
assert (diff_direct > 0) == (I_cookie > I_query)  # Theorem 1: True
```

- **Resultado:** Mesmo com exatamente o mesmo efeito verdadeiro de +6,0%, Cookies/Dispositivos Móveis reporta +9,03% contra +7,04% em Buscas (~2,0 p.p. acima) — provando pelo Teorema 1 que Cookies/Dispositivos Móveis sofre interferência estritamente maior.

### Como Aplicar Passo a Passo

1. Configure duas camadas ortogonais de randomização (ex.: Camada 1 por consulta de busca, Camada 2 por cookie/ID de dispositivo móvel) usando salts de hash independentes.
2. Escolha um delta simétrico de preço neutro em custo (calibrando o desconto de cada camada na metade de um desconto típico de produção para que o desconto duplo seja realista).
3. Valide a composição aditiva de preços em produção para que as células 2×2 exibam corretamente `+2δ`, `0`, `0` e `-2δ`, mantendo as margens em `~+δ` vs. `~-δ`.
4. Calcule o uplift relativo marginal observado `OU_k` de cada experimento e teste a significância estatística de `OU_k - OU_l`; interprete `OU_k > OU_l` como maior interferência `I_k > I_l`.

- **Onde usar:** Experimentos de preço, promoções, taxas ou incentivos em que tratamentos são naturalmente aditivos, simetria neutra em custo é viável e a preferência do usuário por menores preços gera arbitragem direcional clara sob exposição cruzada.
- **Quando evitar:** Features cujos tratamentos não podem ser combinados aditivamente (ex.: redesenhos mutuamente exclusivos de checkout) ou onde usuários expostos a tratamentos conflitantes abandonam o site em vez de converter no braço favorecido.
- **Verificação:** Confirme distribuição balanceada de 25%/25%/25%/25% nas quatro células 2×2 (sem sample ratio mismatch), valide que o delta médio marginal de preço é simétrico (`~+δ` vs. `~-δ`) em ambos os experimentos e verifique `C > I_k`.

### Trade-Offs

- **Delta grande de tratamento (alto poder) vs. calibração em metade de um desconto típico?** Deltas maiores ampliam sinal-ruído e encurtam o teste, mas a soma aditiva dobra a exposição (`-2δ` e `+2δ`), arriscando margem ou susto de preço — calibrar cada camada na metade de um desconto típico preserva o realismo mantendo forte poder.
- **Acréscimo/desconto simétrico (neutro em custo) vs. tratamento apenas com desconto?** Acréscimo/desconto simétrico torna a medição neutra no orçamento e amplia a diferença de preço Controle→Teste (2δ por experimento), enquanto testes apenas com desconto queimam orçamento e reduzem o contraste por real gasto.

### Erros Comuns e Anti-Padrões

- Interpretar erroneamente um uplift observado maior (`OU_k > OU_l`) como prova de que a estratégia `k` 'converte melhor', em vez de reconhecer viés de interferência para cima pelo Teorema 1.
- Esquecer o empilhamento aditivo em camadas simultâneas de preço, entregando acidentalmente a 25% dos usuários um desconto duplo (`-2δ`) ou acréscimo duplo (`+2δ`) fora dos limites de negócio.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluation-methodology): Fornece um teorema formal (`sign(OU_k - OU_l) = sign(I_k - I_l)`) demonstrando como a inflação de métricas em experimentos online pode ser matematicamente invertida em um diagnóstico de interferência.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Valida o ceticismo saudável diante de métricas excepcionalmente fortes: quando um braço parece +2 p.p. melhor que um tratamento idêntico, verifique vazamento estrutural antes de comemorar.

---

## 3. Poder Experimental, a Premissa de Independência e o Relaxamento via Switchback Adaptado

- **Seção original:** ## The Methodology (Power, Independence & Adapted Switchback Design)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/booking-experiment-interference-randomization#simultaneous-vs-switchback-assumptions

> **Em linguagem simples:** Rodar os dois experimentos simultaneamente funciona bem em precificação porque deltas de preço geram efeitos grandes de alto poder e se somam aditivamente — mas a simultaneidade é apenas condição suficiente, não necessária. Quando a exposição dupla viola a independência ou tratamentos não podem ser somados, um desenho switchback adaptado rodando cada experimento exclusivamente em janelas alternadas preserva o Teorema 1, desde que a sazonalidade seja bem controlada.

### Teoria Completa e Raciocínio

Duas propriedades práticas tornam a precificação um terreno especialmente favorável ao desenho simultâneo da Booking.com. Primeiro, tratamentos de preço costumam gerar efeitos grandes (`TU`), o que eleva o poder experimental e permite detectar diferenças estatisticamente significativas de interferência (`OU_k - OU_l`) em um prazo prático. Segundo, acréscimos e descontos percentuais de preço compõem-se naturalmente por aditividade entre dois experimentos sobrepostos.

Contudo, os autores ressaltam com rigor que a execução simultânea é uma condição *suficiente, mas não necessária* para o Teorema 1. A simultaneidade apoia-se em uma premissa comportamental específica: **independência entre os dois experimentos** — ou seja, um usuário não muda de comportamento apenas por estar exposto a ambos ao mesmo tempo (por exemplo, elasticidade-preço não linear entre `+4%`, `0%` e `-4%`, ou desconfiança elevada por mudanças combinadas).

Quando a simultaneidade é inviável tecnicamente de configurar, quando os tratamentos não são aditivos (como dois algoritmos de ranqueamento ou layouts de UI que não podem ser empilhados) ou quando se deseja relaxar a premissa de independência cruzada, a Booking.com propõe um **desenho switchback adaptado**. Nessa variante, cada estratégia de randomização roda *exclusivamente* durante períodos alternados de tempo (ex.: Período A roda apenas randomização por consulta de busca; Período B roda apenas cookies e dispositivos móveis; alternando ao longo de várias janelas).

O switchback adaptado elimina tanto a premissa de independência simultânea quanto o requisito de aditividade dos tratamentos. Fundamentalmente, o Teorema 1 (`sign(OU_k - OU_l) = sign(I_k - I_l)`) continua válido nessa adaptação — já que `C` e `TU` esperados ainda se igualam entre estratégias — sob uma nova premissa explícita: **o cronograma de switchback precisa corrigir bem a sazonalidade** (dia da semana, feriados, picos de demanda e efeito residual entre janelas).

### Princípio e Regra

- **Troque Independência Simultânea por Sazonalidade em Switchback Apenas Quando Necessário:** Use camadas ortogonais simultâneas quando os tratamentos forem aditivos e aproximadamente independentes; migre para um switchback adaptado com períodos exclusivos quando tratamentos não puderem se empilhar ou a exposição dupla distorcer o comportamento, balanceando explicitamente a sazonalidade. *(O Teorema 1 vale em ambos os desenhos desde que `C` e `TU` agregados permaneçam iguais entre as duas estratégias — a escolha de engenharia é apenas qual fator de ruído (interação vs. sazonalidade temporal) é mais fácil controlar.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Tratamentos de precificação tipicamente geram efeitos grandes, o que ajuda o poder experimental.
- A simultaneidade no desenho é uma condição suficiente, mas não necessária.
- A simultaneidade assume independência entre os dois experimentos: um usuário não agiria diferente por estar exposto a ambos.
- Se a simultaneidade for inviável de montar (ou para relaxar a independência), execute um desenho switchback adaptado em que cada experimento roda exclusivamente por um período de tempo.
- O desenho switchback também elimina o requisito de aditividade do tratamento; o Teorema 1 continua válido nesse desenho sob a premissa de que o switchback corrige bem a sazonalidade.

**O que inferimos para engenharia:**
- Em marketplaces de alta consideração (como reservas de hotel onde usuários pesquisam por dias antes de comprar), janelas de switchback curtas demais (ex.: trocas horárias) podem gerar carryover entre janelas quando o usuário vê o Exp 1 de manhã e o Exp 2 à tarde — portanto o tamanho da janela precisa equilibrar controle de sazonalidade e ciclo de compra.
- Usar um calendário contrabalanceado (ex.: ABBA / BAAB em dias da semana pareados em vez de semana A vs. semana B simples) ajuda a cumprir a premissa de correção de sazonalidade.

*O blueprint de switchback contrabalanceado abaixo é um desenho original mostrando como aplicar o switchback adaptado da Booking.com em experimentos de ranqueamento não aditivos.*

### Exemplo Prático (Exemplo Criado para Ensino): Switchback Adaptado Contrabalanceado para Testes de Randomização em Ranqueamento Não Aditivo

- **Cenário:** Um time de ranqueamento de busca quer comparar randomização por cookies/dispositivos vs. consulta de busca usando um tratamento forte de boost de ranking. Diferente de percentuais de preço, duas permutações simultâneas de ranking não se somam de forma limpa.
- **Implementação:** Substitua a grade 2×2 simultânea por um cronograma switchback ABBA/BAAB de períodos exclusivos em dias da semana pareados e registre transições de janela para equilibrar sazonalidade, eliminando aditividade e interação de exposição dupla.

```text
ADAPTED SWITCHBACK SCHEDULE (2-WEEK COUNTERBALANCED BLOCKS)
Unit A = Search Query Split | Unit B = Cookies-Mobile Devices Split
(Each window runs ONE strategy exclusively; identical ranking treatment)

Week 1: Mon[A] Tue[B] Wed[B] Thu[A] Fri[A] Sat[B] Sun[B]
Week 2: Mon[B] Tue[A] Wed[A] Thu[B] Fri[B] Sat[A] Sun[A]

INVARIANT CHECKS:
- Exact weekday balance: A and B each cover every weekday once
- Zero additive stacking needed (only 1 experiment active per period)
- Theorem 1 holds: sign(OU_B - OU_A) == sign(I_B - I_A) if seasonality balanced
```

- **Resultado:** Permite comparar interferência via Teorema 1 em tratamentos não aditivos de ranqueamento ML ou UI, neutralizando sazonalidade por dia da semana e evitando artefatos de exposição dupla.

### Como Aplicar Passo a Passo

1. Audite se a sonda de tratamento escolhida gera tamanho de efeito (`TU`) grande o bastante para dar poder a um teste de diferença de segunda ordem (`OU_k - OU_l`).
2. Verifique dois pré-requisitos para execução simultânea: (a) composição aditiva do tratamento e (b) independência comportamental aproximada sob exposição dupla.
3. Se algum pré-requisito falhar ou a engenharia não suportar camadas simultâneas, implante um switchback adaptado de períodos exclusivos com blocos contrabalanceados de dias da semana/horários.
4. Valide o equilíbrio de sazonalidade entre os períodos A e B (volume de tráfego, taxa base de conversão, exclusão de feriados) antes de interpretar `OU_k - OU_l`.

- **Onde usar:** Ranqueamento ML não aditivo, recomendação, UI de busca ou plataformas de experimentação de camada única onde atribuição dupla simultânea é impossível ou gera risco de interação cruzada.
- **Quando evitar:** Semanas voláteis de liquidação relâmpago, picos de feriados ou choques macro imprevisíveis em que a sazonalidade temporal não pode ser equilibrada com segurança em um switchback.
- **Verificação:** Em execuções simultâneas, verifique se o termo de interação `(Ctrl,Ctrl)+(Test,Test) vs (Ctrl,Test)+(Test,Ctrl)` não revela quebra comportamental severa; em switchbacks, confirme paridade de tráfego e conversão base entre as janelas A e B.

### Trade-Offs

- **Desenho fatorial 2×2 simultâneo vs. switchback adaptado?** Execuções simultâneas eliminam completamente deriva de calendário/sazonalidade e terminam mais rápido, mas exigem tratamentos aditivos e independência entre experimentos; switchbacks dispensam aditividade e independência, porém introduzem risco de sazonalidade e costumam exigir horizontes maiores para equilibrar blocos temporais.
- **Sonda de preço com efeito grande vs. sonda de feature com efeito pequeno?** Comparar dois uplifts (`OU_k - OU_l`) é um problema de diferença-de-diferenças que exige mais poder que um teste A/B comum — usar uma sonda de preço de alto sinal torna o desvio de interferência detectável rapidamente, enquanto uma feature fraca pode deixar ambos os braços submersos em ruído.

### Erros Comuns e Anti-Padrões

- Rodar um teste sequencial ingênuo (Semana 1 = Unidade A, Semana 2 = Unidade B) sem contrabalancear sazonalidade e atribuir variações de calendário a diferenças de interferência.
- Assumir independência estrita em experimentos simultâneos sem checar se células extremas de acréscimo duplo (`+4%`) ou desconto duplo (`-4%`) causam quedas não lineares de comportamento.

### Conexões no Cérebro

- **[confirms] ai-engineering** (evaluate-ai-systems): Reforça tornar explícitas as premissas ocultas da avaliação — identificando exatamente quando independência simultânea vs. controle de sazonalidade em switchback é a condição limitante de validade.
- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Espelha experimentação orientada a risco: trocar um risco de falha (interação por exposição dupla) por outro risco controlável (sazonalidade de calendário) com limites explícitos de mitigação.

---

## 4. Resultados Replicados em Produção (~2 p.p.), Impossibilidade do I_k Real e Veredito de UX

- **Seção original:** ## Results & ## Summary and Conclusion
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/booking-experiment-interference-randomization#empirical-results-and-marketplace-limits

> **Em linguagem simples:** Em duas execuções completas em produção (a segunda explicitamente como reteste contra falsa descoberta), a randomização por cookies e dispositivos móveis gerou um uplift observado ~2 pontos percentuais maior e estatisticamente significativo do que consultas de busca — provando pelo Teorema 1 que cookies/dispositivos sofre interferência substancialmente maior. Embora a interferência absoluta real `I_k` seja impossível de medir em qualquer marketplace digital, a prova relativa estabelece com robustez que consultas de busca são melhores tanto em viés quanto em experiência do usuário na Booking.com.

### Teoria Completa e Raciocínio

Para se proteger contra falsas descobertas, a Booking.com executou toda a medição de experimento duplo *duas vezes*, tratando a Medição 2 explicitamente como um reteste independente da Medição 1. Ambas as execuções convergiram para a mesma conclusão: a randomização por cookies e dispositivos móveis gerou um uplift relativo observado cerca de **2 pontos percentuais (~2 p.p.) maior** do que a randomização por consultas de busca. Os autores destacam que ~2 p.p. representam uma **proporção substancial do efeito do tratamento** e foram **estatisticamente significativos em ambas as execuções**.

Inspecionar a Figura 2 (uplift acumulado anonimizado de `start` até `end` com bandas sombreadas de intervalo de confiança nas duas execuções) revela uma lição operacional extra sobre estabilidade em experimentos online. Na Medição 1, Cookies-Dispositivos Móveis começa acima de Consultas de Busca com bandas amplas e sobrepostas antes de estabilizar ~2 p.p. acima com intervalos separados. Na Medição 2, Consultas de Busca chega a começar *acima* de Cookies-Dispositivos Móveis no `start` (também com bandas amplas sobrepostas), cruza cedo durante a execução e converge para exatamente a mesma separação estatisticamente significativa de ~2 p.p. no `end` — ilustrando por que olhar cedo demais engana e por que convergência completa e replicação importam.

Aplicando o Teorema 1 (`OU_k - OU_l > 0 <=> I_k > I_l`), o uplift observado ~2 p.p. maior prova diretamente que, no contexto da Booking.com, a interferência é maior na randomização por cookies e dispositivos móveis do que por consultas de busca. De forma transparente, os autores reconhecem um limite inerente do método: ele compara `I_k` vs. `I_l` sem medir o nível absoluto real `I_k` do experimento `k`.

Em vez de encarar isso como defeito, a Booking.com explica por que medir o `I_k` absoluto real é fundamentalmente impossível na realidade de marketplaces digitais por duas razões estruturais: (1) exigiria identificação verdadeira e universal de cada usuário entre todos os dispositivos, navegadores, cookies e contas; e (2) mesmo que a identificação perfeita existisse, usuários interagem entre si (como familiares, acompanhantes de viagem ou oferta compartilhada do marketplace), criando outra camada de interferência por **efeitos de transbordamento (spillover) / rede**. Mesmo sem `I_k` absoluto, a medição relativa comprova de forma robusta que a randomização por consulta de busca é o melhor desenho para experimentos de preço na Booking.com — unindo menor viés de interferência e uma experiência de produto mais consistente e amigável.

### Princípio e Regra

- **Replique Antes de Padronizar e Aceite Absolutos Inobserváveis:** Execute um reteste completo de replicação antes de mudar padrões de randomização da plataforma, aguarde a convergência das bandas acumuladas após cruzamentos iniciais e otimize o viés relativo mensurável quando a verdade absoluta for fundamentalmente inobservável. *(Curvas acumuladas iniciais se cruzam por ruído e execuções únicas correm risco de falsa descoberta, enquanto perseguir um `I_k` absoluto imensurável atrasa reduções práticas de viés que melhoram precisão causal e UX hoje.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A Booking.com rodou a metodologia duas vezes, com a segunda medição funcionando como reteste da primeira para combater preocupações de falsa descoberta.
- Resultados consistentes nas duas medições: cookies e dispositivos móveis geraram um uplift observado ~2 p.p. maior comparado a consultas de busca — representando proporção substancial do efeito do tratamento e sendo estatisticamente significativo em ambas as execuções.
- Pelo Teorema 1, a interferência é maior com cookies e dispositivos móveis do que com consultas de busca no contexto da Booking.com.
- A Figura 2 exibe o uplift acumulado anonimizado (de start a end) com bandas sombreadas de incerteza nas Medições 1 e 2 (Cookies-Dispositivos Móveis em laranja, Consultas de Busca em azul), mostrando sobreposição/cruzamento inicial na Medição 2 e separação limpa ao final em ambas.
- O desenho não mede a interferência absoluta real `I_k`, o que é impossível na realidade de marketplaces digitais porque (a) exigiria identificação real do usuário e (b) usuários interagem entre si gerando interferência via efeitos de spillover/rede.
- A randomização por consulta de busca é robustamente o melhor desenho para experimentos de preço na Booking.com, entregando menor viés de interferência e experiência de produto mais consistente e amigável.

**O que inferimos para engenharia:**
- Um viés para cima de ~2 p.p. que representa uma 'proporção substancial' do efeito de precificação é grande o bastante para gerar alocação errada de capital — por exemplo, superestimar elasticidade-preço e aprovar descontos permanentes cujo ROI incremental real é bem menor.
- Como a Medição 2 começou com Consultas de Busca temporariamente acima de Cookies-Dispositivos Móveis antes de inverter, times rodando esse diagnóstico PRECISAM pré-registrar tamanho de amostra/horizonte de parada e proibir decisões precoces durante a fase inicial de alta variância.

*O protocolo de replicação e gate de decisão abaixo é um checklist original operacionalizando a disciplina de reteste da Booking.com, a convergência da Figura 2 e a consciência de viés residual.*

### Exemplo Prático (Exemplo Criado para Ensino): Gate de Replicação em Duas Execuções para Mudança de Padrão de Randomização

- **Cenário:** A Medição 1 de um teste frente a frente mostra a Unidade B (cookies/dispositivos) +2 p.p. acima da Unidade A (consultas de busca) no fim do horizonte. Stakeholders querem migrar a plataforma imediatamente após a Execução 1.
- **Implementação:** Imponha um gate de replicação em duas execuções: trave a duração do horizonte antes de começar (sem parada precoce durante sobreposição/cruzamento inicial), rode uma Medição 2 independente, exija mesmo sinal e significância estatística em ambas e documente que interferência residual de rede/spillover continua existindo mesmo na unidade vencedora.

```text
PLATFORM STANDARDIZATION GATE (BOOKING.COM RETEST PATTERN)
[1] Pre-register horizon T & alpha (prohibit early peeking on cumulative plots)
[2] Measurement 1: Wait until t = T -> verify OU_B - OU_A > 0 (stat. sig.)
[3] Measurement 2 (Retest): Independent window, fresh salt
    - Expect early noise/crossover near start; evaluate only at t = T
    - Require SAME direction (OU_B > OU_A) AND stat. significance
[4] Adopt Unit A (lower OU -> lower interference I_A) as default pricing unit
[5] Caveat in Platform Docs: I_A < I_B, NOT I_A == 0 (spillover/network effects remain)
```

- **Resultado:** Elimina migrações por falsa descoberta disparadas por anomalias de execução única ou leitura precoce, fundamentando os padrões da plataforma em evidência causal replicada e ressalvas realistas.

### Como Aplicar Passo a Passo

1. Pré-registre duração do experimento e poder estatístico antes de começar; use curvas de uplift acumulado apenas para monitoramento, nunca para parada precoce.
2. Após a Medição 1 atingir o horizonte completo com diferença estatisticamente significativa, execute um reteste independente (Medição 2) para afastar falsa descoberta.
3. Adote a unidade com menor uplift (menor interferência pelo Teorema 1) quando ambas as execuções concordarem em direção e significância, validando o alinhamento com consistência de UX.
4. Documente claramente para analistas que vencer a comparação relativa minimiza — mas não zera — a interferência, pois efeitos de rede entre usuários e identidade imperfeita persistem.

- **Onde usar:** Decisões de alto impacto na arquitetura de plataformas de experimentação (mudar a unidade padrão de randomização de uma organização de preço, busca ou marketplace) onde uma falsa descoberta descalibraria centenas de experimentos futuros.
- **Quando evitar:** Ajustes pontuais reversíveis de baixo impacto em texto de UI onde rodar duas medições metodológicas completas custa mais do que a própria decisão da feature.
- **Verificação:** Confirme que tanto a Medição 1 quanto a Medição 2 apresentam intervalos de confiança separados (ou p < alfa em `OU_k - OU_l`) na mesma direção nos tempos finais pré-registrados.

### Trade-Offs

- **Rodar um reteste completo (Medição 2) vs. agir logo após a Medição 1?** Retestar dobra o tempo de calendário e o tráfego de medição, mas para escolhas estruturais de plataforma que governam todos os experimentos futuros de preço, eliminar falsas descobertas compensa amplamente a execução extra.
- **Aceitar superioridade relativa (`I_A < I_B`) vs. investir pesado em estimar `I_A` absoluto?** Perseguir o `I_k` absoluto real bate em uma parede insolúvel (ausência de ID universal + efeitos de spillover/rede entre humanos); agir sobre superioridade relativa replicada captura ganhos imediatos de menor viés e melhor UX.

### Erros Comuns e Anti-Padrões

- Olhar cedo demais para curvas de uplift acumulado na janela inicial ruidosa (quando a Medição 2 mostrou brevemente Consultas de Busca acima) e declarar o vencedor errado.
- Afirmar que a unidade vencedora tem 'interferência zero', ignorando vazamento residual entre buscas e efeitos de spillover/rede entre usuários.

### Conexões no Cérebro

- **[confirms] ai-engineering** (evaluate-ai-systems): Confirma que avaliação online confiável de sistemas de IA/ML exige replicação contra falsas descobertas, paciência além da variância inicial e honestidade sobre confundidores imensuráveis como efeitos de rede.
- **[confirms] arch-hard-parts** (no-best-practices): Demonstra que a conclusão vale especificamente 'para o contexto da Booking.com' — cada marketplace precisa medir sua própria interferência relativa em vez de copiar cegamente a unidade de randomização de outra empresa.

---

## Diagramas e Modelos Visuais

### Table 1 (Inspected Visual) — Desenho Fatorial 2×2 Simultâneo e Neutro em Custo para Medição de Interferência

- **O que mostra:** Uma matriz ortogonal 2×2 de precificação cruzando o Experimento 1 (Divisão por Consultas de Busca: Controle +2% vs. Teste -2%) com o Experimento 2 (Divisão por Cookies-Dispositivos Móveis: Controle +2% vs. Teste -2%), gerando células conjuntas aditivas (+4%, 0%, 0%, -4%) e médias marginais em verde idênticas (Avg.~ +2% vs. Avg.~ -2%) para cada experimento individual.
- **Como ler:** Leia as células internas 2×2 para ver o preço aditivo recebido por um usuário elegível exposto aos dois experimentos simultaneamente (incluindo o desconto duplo de -4% e o acréscimo duplo de +4%). Depois leia a coluna verde à direita (Experimento 1) e a linha verde inferior (Experimento 2): ambos comparam um deslocamento marginal idêntico de ~+2% vs. ~-2%, logo qualquer diferença significativa no uplift observado `OU_k` isola a diferença de interferência `I_k` pelo Teorema 1.
- **Insight central:** Acréscimos e descontos simétricos ortogonais mantêm ambos os experimentos marginais neutros em custo e com poder idêntico, transformando a arbitragem entre braços em um sinal estritamente monotônico (`OU_k > OU_l <=> I_k > I_l`).

```text
                      Experiment 2: Cookies-Mobile Devices Split
                     +-------------------+-------------------+------------------+
                     | Control (Markup)  |  Test (Markdown)  | [Experiment 1]   |
+--------------------+-------------------+-------------------+------------------+
| Exp 1: Search      |  +2% + 2% = +4%   |   +2% - 2% = 0%   |  Avg.~ +2%       |
| Control (Markup)   |  (double markup)  |   (cancels out)   |  (marginal ctrl) |
+--------------------+-------------------+-------------------+------------------+
| Exp 1: Search      |  -2% + 2% = 0%    |  -2% - 2% = -4%   |  Avg.~ -2%       |
| Test (Markdown)    |  (cancels out)    | (double discount) |  (marginal test) |
+--------------------+-------------------+-------------------+------------------+
| [Experiment 2]     |  Avg.~ +2%        |  Avg.~ -2%        | Compare OU_1 vs  |
| (marginal summary) |  (marginal ctrl)  |  (marginal test)  | OU_2 (Theorem 1) |
+--------------------+-------------------+-------------------+------------------+
   Theorem 1: OU_k = (TU + 2*I_k) / (C - I_k)  ==>  OU_k > OU_l  <==>  I_k > I_l
```

### Figure 2 (Inspected Visual) — Uplift Observado Acumulado Anonimizado na Medição 1 e no Reteste (Medição 2)

- **O que mostra:** Dois gráficos temporais lado a lado (Medição 1 à esquerda, reteste Medição 2 à direita) acompanhando o Uplift Observado (%) acumulado de `start` até `end` com bandas sombreadas de intervalo de confiança para Cookies-Dispositivos Móveis (laranja) e Consultas de Busca (azul).
- **Como ler:** Acompanhe cada painel da esquerda para a direita, de `start` até `end`. Observe os intervalos de confiança amplos e sobrepostos no início — inclusive na Medição 2, onde Consultas de Busca começa acima de Cookies-Dispositivos Móveis antes de cruzar. Conforme a amostra cresce até `end`, as bandas se estreitam e se separam limpidamente em ambas as execuções, deixando Cookies-Dispositivos Móveis consistentemente ~2 p.p. acima de Consultas de Busca.
- **Insight central:** A separação consistente de ~2 p.p. em duas execuções independentes afasta falsa descoberta e prova maior interferência em Cookies-Dispositivos Móveis — enquanto o cruzamento inicial na Medição 2 alerta contra decisões precoces antes da convergência amostral.

```text
        Measurement 1 (Initial Run)                  Measurement 2 (Retest)
  Uplift                                       Uplift
    ^   \ (wide early CIs)                       ^      /---o---o---o---o---o  Cookies/Devices
    |    o----o---o---o---o---o  Cookies/Devices |     /         (~+2pp gap)
    |            (~+2pp gap)                     |  s-s   (early crossover!)
    |   s---s---s---s---s---s--- Search Queries  | /   \s---s---s---s---s---s  Search Queries
    +--------------------------->                +--------------------------->
      start                  end                   start                  end

  [Both runs converge to non-overlapping CIs: OU_cookie - OU_query ~= +2pp ==> I_cookie > I_query]
```

## Comparação de Estratégias de Randomização e Mitigação de Interferência Online

| Estratégia | Perfil de Interferência e Viés | Poder Estatístico e Custo | Adequação Operacional e Legal/UX |
| --- | --- | --- | --- |
| Divisão por Cookies e Dispositivos Móveis | Vaza por limpeza de cookies, troca web↔app e múltiplas contas; viés de uplift ~2 p.p. maior na Booking.com | Alto poder estatístico; baixa complexidade de implementação | Risco de preços inconsistentes entre dispositivos e questões legais ao exibir preços distintos a usuários diferentes |
| Divisão por Consulta de Busca | Vaza quando usuários fazem múltiplas buscas; interferência empiricamente menor (~2 p.p. abaixo) na Booking.com | Poder estatístico alto comparável; normalização moderada da chave de busca | Melhor alinhamento legal em precificação e experiência consistente para consultas idênticas |
| Randomização por Clusters | Reduz vazamento entre braços agrupando unidades correlacionadas em clusters amplos | Perda severa de poder estatístico (menor N efetivo, maior variância) + manutenção de modelagem de clusters | Reservada para casos de forte spillover/efeito de rede onde nenhuma unidade de alto poder basta |
| Medição Relativa Dual (2×2 Simultâneo / Switchback) | Identifica o sinal exato de `I_k - I_l` pelo Teorema 1 sem depender do `I_k` absoluto imensurável | Alto poder em sondas de preço; 2 execuções recomendadas contra falsa descoberta | Simultâneo exige tratamentos aditivos/independentes; switchback adaptado dispensa ambos se a sazonalidade for controlada |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#evaluation-methodology** (2026-12-17): Adiciona um teorema formal de avaliação online de 2026 (Teorema 1 da Booking.com: `sign(OU_k - OU_l) = sign(I_k - I_l)`) provando que um uplift relativo observado maior entre tratamentos idênticos de preço revela *maior* viés de interferência SUTVA (~2 p.p.), oferecendo um diagnóstico de alto poder quando o viés absoluto `I_k` é inobservável.
- **[CONFIRMS] ai-engineering#evaluate-ai-systems** (2026-12-17): Confirma que avaliação online em produção exige replicação disciplinada (reteste Medição 2 da Booking.com contra falsas descobertas), convergência até o horizonte completo além de cruzamentos iniciais e consciência explícita de confundidores reais como identidade fragmentada e efeitos de spillover/rede entre usuários.
- **[CONFIRMS] arch-hard-parts#build-your-own-trade-off-analysis** (2026-12-17): Confirma que o design de plataformas de experimentação é uma análise de trade-offs específica do domínio: em vez de aceitar cegamente a perda de poder e o custo de modelagem da clusterização, a Booking.com quantificou a interferência relativa entre unidades de poder equivalente junto a conformidade legal de preço e consistência de UX.
- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-12-17): Confirma o ceticismo pragmático frente a números experimentais suspeitamente fortes: um uplift observado ~2 p.p. maior sob randomização por cookies e dispositivos móveis revelou-se viés de canibalização para cima em vez de conversão superior, reforçando o hábito de checar invariantes estruturais e rodar retestes.
