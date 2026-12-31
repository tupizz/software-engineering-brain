# ART-19 · Melhorando o ranking de busca para mapas

> Como o Airbnb substituiu a ordenação de listas por probabilidade de reserva nos mapas por três modelos progressivos de atenção do usuário — limites de razão de probabilidade (α), níveis visuais com mini-pins e centralização espacial do mapa.

- **Autor / Organização:** Malay Haldar, Hongwei Zhang, Kedar Bellare, Sherry Chen · Airbnb
- **Publicado em:** 2026-02-25
- **Trilha:** IA Aplicada e Experimentação
- **Fonte Original:** https://airbnb.tech/ai-ml/improving-search-ranking-for-maps/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/airbnb-search-ranking-for-maps
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 16/19 extracted (3 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Algoritmos de ranking projetados para listas 1D dependem do decaimento monótono da atenção do topo para a base, fazendo com que ordenar por probabilidade de reserva direcione naturalmente mais atenção aos melhores candidatos. Em mapas 2D, os pins se espalham geograficamente sem ordem de ranking, então reutilizar o ranking de listas inunda o pequeno orçamento de cliques do usuário com pins de baixa probabilidade, aumenta o esforço de descoberta e desperdiça onde as pessoas realmente olham na tela.
- **Público-alvo:** Engenheiros de ML aplicado e ranking de busca, times de produtos geoespaciais e marketplaces, especialistas em experimentação/testes A/B e arquitetos de co-design UI/ML construindo interfaces de descoberta não lineares.
- **Argumento central:** Como usuários interagem com mapas 2D de forma fundamentalmente diferente de listas 1D, melhorar a busca em mapas exige modelar explicitamente o fluxo de atenção na interface em estágios progressivamente mais sofisticados: primeiro limitando a qualidade dos pins sob atenção uniforme via um limite de razão de probabilidade de reserva (α), depois introduzindo hierarquia visual de atenção (pins regulares com preço vs. mini-pins com CTR 8× menor) quando o layout fixa a quantidade de pins e, por fim, modelando o decaimento espacial de CTR em 2D para recentralizar o mapa sobre os anúncios mais prováveis.
- **Progressão:** O artigo mostra por que o decaimento de CTR por posição em listas quebra em pins espalhados no mapa (Figuras 1–2), apresenta o modelo de atenção uniforme com orçamento finito de cliques e o limite de razão α validado em testes A/B (Figuras 3–4), adapta-se à contagem fixa de 18 pins no desktop com mini-pins visuais em dois níveis (Figuras 5–7), modela mapas de calor de CTR por coordenada 2D no mobile e desktop para guiar a recentralização ótima por busca em grade (Figuras 8–9) e encerra com o desafio aberto de representar toda a variedade de anúncios e a referência ao artigo publicado na KDD ’24.

### Como Explicar para Humanos

Pense em uma lista ranqueada como uma prateleira de loja da altura dos olhos até o chão: basta colocar os melhores itens em cima para os clientes verem primeiro. Um mapa é uma mesa cheia vista de cima — não existe 'topo da lista', e a maioria dos hóspedes toca em apenas 1 a 4 pins. O Airbnb resolveu isso em três passos: primeiro, tirou a poluição de opções fracas com um corte de qualidade (α) para que os pins visíveis sejam fortes; segundo, quando o desktop obriga a exibir todos os 18 pins, encolheu os mais fracos em pontinhos sem preço (mini-pins) que atraem 8× menos cliques; terceiro, moveu a câmera do mapa para colocar o melhor agrupamento bem no centro, onde olhos e dedos naturalmente clicam primeiro.

### Como Operacionalizar em LLMs

Aplique esta progressão sempre que otimizar ranking de ML para interfaces espaciais 2D ou não lineares (mapas, canvases, grades sem leitura estritamente de cima para baixo): (1) nunca assuma que o decaimento de atenção por posição 1D vale em coordenadas 2D; (2) meça o orçamento de cliques em itens distintos e pode distratores de baixa probabilidade usando uma razão máxima-para-mínima de probabilidade α quando a contagem de itens for flexível; (3) quando o contrato de UI fixar a contagem de itens (ex.: grade desktop de 18 cards acoplada 1-para-1 a 18 pins), use hierarquia de saliência visual (pins com preço vs. mini-pins sem preço) para criar CTR diferencial; (4) meça mapas de calor empíricos de CTR 2D por plataforma (mobile vs. desktop) e avalie uma grade discreta de centros candidatos para alinhar a densidade de alta probabilidade ao pico de atenção; e (5) avalie cada mudança em conversão, qualidade pós-transação (viagens 5 estrelas), eficiência de descoberta (impressões/cliques até descoberta) e esforço físico de interação (movimentos de mapa).

## Princípios Centrais

- **A Topologia de Atenção da Interface Dita a Formulação do Ranking:** Um objetivo de ranking construído para decaimento monótono em listas 1D quebra em mapas 2D; modele como a atenção do usuário realmente se distribui na superfície antes de ajustar scores.
- **Proteja Orçamentos Escassos de Clique com Limites de Razão de Probabilidade:** Quando usuários inspecionam apenas poucos pins sem ordem de lista, limitar a razão entre a maior e a menor probabilidade de reserva (α) impede que pins fracos canibalizem cliques preciosos.
- **Projete Níveis de Saliência Visual Quando a Contagem de Itens For Fixa:** Quando contratos de UI impedem podar itens (como a paridade de 18 cards para 18 pins no desktop), introduza níveis visuais como mini-pins sem preço para criar atenção diferencial sem quebrar a paridade do layout.
- **Alinhe a Geometria do Viewport à Atenção Espacial Empírica:** Como o CTR no mapa atinge o pico próximo ao centro do viewport e cai acentuadamente nas bordas e cantos, tratar o posicionamento do centro do mapa como decisão de ranking eleva conversões e reduz o esforço de arrastar o mapa.
- **Valide Mudanças de Ranking em Qualidade e Esforço de Descoberta, Não Só Volume:** Combine métricas de conversão (reservas não canceladas) com qualidade pós-experiência (viagens 5 estrelas) e proxies de atrito (impressões até descoberta, cliques até descoberta, movimentos no mapa) para confirmar ganhos reais ao usuário.

---

## 1. Por Que as Premissas de Ranking em Listas 1D Quebram em Mapas 2D

- **Seção original:** Introduction & What is different about maps?
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/airbnb-search-ranking-for-maps#list-vs-map-attention-breakdown

> **Em linguagem simples:** O ranking clássico funciona em listas porque a atenção cai drasticamente a partir da posição 0, fazendo com que ordenar por probabilidade de reserva dê mais visibilidade aos melhores anúncios. Em um mapa, os pins ficam espalhados geograficamente sem ordem de cima para baixo — tornando a simples ordenação por probabilidade ineficaz.

### Teoria Completa e Raciocínio

A busca é o mecanismo central do Airbnb para conectar hóspedes a anfitriões, apresentada por duas interfaces distintas: `list-results` (uma lista de cards retangulares com foto do anúncio, preço, avaliação e outros detalhes) e `map-results` (pins ovais espalhados em um mapa geográfico mostrando o preço de cada anúncio). Desde a criação do Airbnb, ambas as interfaces eram alimentadas pelo mesmo núcleo de ranking: estimar a probabilidade de reserva de cada anúncio a partir de vários fatores, ordenar em ordem decrescente e selecionar os primeiros para exibição.

Em `list-results`, essa estratégia de ordenação se apoia em uma lei empírica forte de leitura humana: a atenção do usuário decai acentuadamente do topo da lista em direção à base. A curva de taxa de cliques (CTR) normalizada por posição de ranking do Airbnb (Figura 1, posições 0 a 15) quantifica essa queda: a posição 0 tem CTR normalizado `1,0`, a posição 1 cai para cerca de `0,63`, a posição 2 cai para cerca de `0,5`, e a taxa segue caindo até cerca de `0,13` na posição 15. Como os primeiros lugares recebem quase 8× mais atenção do que a posição 15, atribuir posições em ordem decrescente de probabilidade de reserva alinha automaticamente os melhores anúncios à maior atenção dos usuários.

Em `map-results`, essa premissa fundamental desmorona por completo. Como ilustra uma busca em mapa para dois hóspedes entre 26 e 27 de novembro em um trecho costeiro com pins de preço espalhados de `$131` a `$732` (Figura 2), os anúncios ficam presos a coordenadas geográficas fixas em vez de slots ordenados. Não há lista ranqueada nem decaimento de atenção por índice de posição. Uma vez que um anúncio entra no conjunto exibido no mapa, sua ordem relativa no vetor ordenado deixa de controlar quanta atenção ele recebe — tornando a simples ordenação por probabilidade inaplicável aos mapas.

### Princípio e Regra

- **Verifique Premissas de Decaimento de Atenção Antes de Reusar um Ranker Entre UIs:** Antes de reutilizar um ranker de lista 1D em um mapa 2D, grade ou canvas, meça o CTR empírico por coordenada espacial em vez de assumir que o decaimento por posição de lista continua válido. *(A ordenação só otimiza a utilidade esperada quando a ordem de exibição controla monotonicamente a exposição; quando a geografia dita a posição, o ranking precisa controlar o conjunto selecionado, a saliência visual e o enquadramento do viewport.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O Airbnb exibe resultados via `list-results` (cards retangulares com foto, preço, avaliação e outros detalhes) e `map-results` (pins ovais no mapa mostrando o preço).
- Desde o início, o mesmo algoritmo central de ranking alimentava ambas as interfaces: ordenar anúncios por probabilidade de reserva e selecionar os primeiros para exibição.
- A Figura 1 plota o CTR normalizado por posição de busca de 0 a 15: posição 0 = 1,0, posição 1 ≈ 0,63, posição 2 ≈ 0,5, caindo para ≈ 0,13 na posição 15.
- A Figura 2 mostra uma busca costeira no mapa para dois hóspedes (26–27 nov) com pins de preço espalhados de $131 a $732 sem lista ranqueada; como não há decaimento de atenção por posição no mapa, ordenar por probabilidade de reserva deixa de ser aplicável aos pins exibidos.

**O que inferimos para engenharia:**
- Essa falha se generaliza além de mapas de viagem para qualquer superfície de descoberta 2D ou multicoluna (mapas imobiliários, mapas de restaurantes/delivery, painéis visuais, grafos interativos) onde rankers de backend assumem leitura sequencial de cima para baixo.
- Avaliar um ranker de mapas apenas com métricas offline de lista como NDCG@K pode enganar os times, pois o desconto logarítmico de posição `1/log2(i+2)` do NDCG não corresponde à forma como usuários inspecionam pins em um mapa 2D.

*A auditoria diagnóstica de atenção na superfície abaixo é uma criação original ilustrando como testar se o modelo de atenção do backend de ranking corresponde a um frontend de mapa 2D antes de alterar pesos do modelo.*

### Exemplo Prático (Exemplo Criado para Ensino): Auditoria Pré-Modelagem de Atenção na Superfície (Lista vs. Mapa)

- **Cenário:** Um time de marketplace vê ganhos fortes de NDCG offline com um novo modelo de conversão na busca em lista, mas usuários mobile focados em mapa mantêm reservas estagnadas e alta taxa de abandono.
- **Implementação:** Registre `(rank_index, clicked)` nas impressões de lista e `(norm_x, norm_y, pin_count, score_rank, clicked)` nas impressões de mapa, comparando a correlação CTR-por-posição vs. CTR-por-coordenada.

```text
-- Diagnose whether rank index still predicts user attention on maps
SELECT
  surface,                                  -- 'list' vs 'map'
  score_rank,
  COUNT(*) AS impressions,
  AVG(CASE WHEN clicked THEN 1.0 ELSE 0.0 END) AS ctr
FROM search_impressions
WHERE score_rank BETWEEN 0 AND 15
GROUP BY surface, score_rank
ORDER BY surface, score_rank;

-- Expected diagnostic signature:
-- list : steep monotone decay (rank 0 = 1.0x -> rank 15 ~ 0.13x)
-- map  : flat / weakly correlated by score_rank -> switch from sorting to
--        set selection (alpha), visual salience tiers, and spatial centering
```

- **Resultado:** Comprova empiricamente se a ordem do score controla a atenção na superfície-alvo, evitando desperdiçar meses afinando um ranker de lista 1D para uma interface espacial 2D.

### Como Aplicar Passo a Passo

1. Separe a telemetria de impressões para superfícies de lista (`list-results`) e mapa (`map-results`) em vez de agregá-las juntas.
2. Plote o CTR normalizado por `score_rank` em ambas as superfícies para verificar se existe decaimento monótono de posição no mapa.
3. Pare de usar descontos de posição de lista 1D (como NDCG bruto sobre a ordem dos pins retornados) como único proxy offline de qualidade do mapa.
4. Reformule o ranking de mapas em torno das três alavancas que realmente moldam a atenção 2D: quais pins aparecem, qual a saliência visual de cada pin e onde o viewport é centralizado.

- **Onde usar:** Qualquer produto de busca, recomendação ou descoberta que renderize itens pontuados em um mapa 2D, planta espacial ou canvas não sequencial ao lado de uma lista tradicional.
- **Quando evitar:** Feeds 1D estritamente sequenciais, listas mobile em coluna única ou menus de autocompletar onde a leitura de cima para baixo já domina a exposição.
- **Verificação:** Confirme que existem curvas separadas de posição vs. CTR para lista e mapa no seu painel de analytics antes de propor qualquer mudança no algoritmo de ranking.

### Trade-Offs

- **Pipeline compartilhado de lista/mapa vs. camada de pós-ranking específica para mapas?** Compartilhar o estimador base de probabilidade de reserva evita duplicar a infraestrutura de treino de ML, enquanto adicionar uma camada de atenção específica para mapas (limites de seleção, níveis visuais, centralização) adapta a saída ao comportamento 2D sem fraturar a semântica do score.
- **Otimizar o ranking do mapa independentemente vs. manter paridade estrita com a lista?** Desacoplar a seleção do mapa destrava grandes ganhos de reserva no mobile, mas telas desktop de painel duplo exigem coordenação entre a grade de cards à esquerda e os pins à direita — criando a restrição de contagem fixa resolvida na Seção 3.

### Erros Comuns e Anti-Padrões

- Assumir que uma melhoria de modelo validada em NDCG de lista 1D se transfere automaticamente para busca em mapa 2D.
- Despejar todos os top-K anúncios no mapa com estilo visual idêntico como se a posição 1 e a posição 50 recebessem exposições diferentes.

### Conexões no Cérebro

- **[confirms] philosophy-design** (different-layer-different-abstraction): Confirma o princípio de Ousterhout de que vazar uma abstração de lista 1D diretamente para uma camada espacial 2D gera comportamento desalinhado; a camada de mapa precisa de sua própria abstração de atenção.
- **[updates] ai-engineering** (ai-architecture-user-feedback): Estende o Cap. 10 de AIE mostrando como a própria geometria da UI molda o feedback implícito de cliques e invalida objetivos de ranking desenhados para outra superfície.

---

## 2. Modelagem de Atenção Uniforme e Limite de Razão de Probabilidade (α)

- **Seção original:** Uniform user attention
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/airbnb-search-ranking-for-maps#uniform-attention-probability-bounds

> **Em linguagem simples:** Assumindo que a atenção se espalha igualmente pelos pins do mapa — e sabendo que a maioria dos hóspedes clica em apenas 1 a 4 pins — exibir muitos pins fracos dilui os cliques e afasta dos melhores anúncios. Limitar a razão entre a maior e a menor probabilidade de reserva com o parâmetro α podou o ruído e gerou um dos maiores ganhos de reservas na história de ranking do Airbnb (+1,7% em reservas não canceladas, +1,6% em viagens 5 estrelas).

### Teoria Completa e Raciocínio

Para adaptar o ranking aos mapas, o Airbnb partiu da premissa de modelagem mais direta: a atenção do usuário se distribui uniformemente por todos os pins exibidos no mapa. Sob atenção uniforme, a escassez de esforço do usuário se torna o gargalo dominante. Os dados empíricos de orçamento de cliques na Figura 3 (percentual de buscadores por número de pins distintos clicados) mostram quão limitada é a exploração: cerca de `39%` clicam em apenas `1` pin distinto, `19%` em `2`, `12%` em `3` e `8%` em `4` (somando cerca de 78% clicando em até 4 pins), com a fatia caindo continuamente até quase `0%` em `20` pins.

Esse orçamento finito de cliques cria um trade-off clássico de precisão versus abrangência no mapa. Exibir muitos pins aumenta o risco de que os poucos cliques do buscador sejam consumidos por opções medianas, deixando passar os melhores anúncios disponíveis. Por outro lado, restringir demais o mapa apenas às escolhas de topo eleva a probabilidade média de encontrar algo adequado, mas corre o risco de remover a opção preferida de um usuário com gosto específico.

O Airbnb operacionalizou e testou esse equilíbrio por meio do parâmetro de controle `α` (alfa), definido como um limite superior para a razão entre a maior probabilidade de reserva e a menor probabilidade de reserva ao selecionar os pins do mapa (`p_max / p_min <= α`, o que equivale a impor um piso dinâmico `p_min >= p_max / α`). Quanto mais restrito o limite `α`, maior a probabilidade média de reserva dos anúncios apresentados como pins, filtrando opções muito abaixo do melhor candidato do viewport; quanto mais relaxado, maior a amplitude de probabilidades admitidas.

O Airbnb testou três configurações de `α` (`restricted`, `medium` e `relaxed`) em experimentos A/B online (Figura 4), medindo quatro métricas: conversão (`Uncanceled bookings`), qualidade pós-estadia (`5-star trips` no grupo de tratamento vs. controle) e duas métricas de eficiência de descoberta — `Average impressions to discovery` (quantos pins o buscador precisa processar antes de clicar no anúncio que acaba reservando) e `Average clicks to discovery` (quantos pins precisa clicar até encontrar o anúncio reservado). Os ganhos cresceram monotonicamente ao restringir `α`: `relaxed` gerou `+0,35%` em reservas não canceladas, `+0,2%` em viagens 5 estrelas, `-4,0%` em impressões até descoberta e `-0,25%` em cliques até descoberta; `medium` gerou `+1,1%`, `+1,0%`, `-9,6%` e `-2,5%`; e `restricted` alcançou `+1,7%` em reservas não canceladas, `+1,6%` em viagens 5 estrelas, `-14%` em impressões até descoberta e `-5,7%` em cliques até descoberta. O lançamento da versão `restricted` resultou em um dos maiores ganhos de reservas da história de ranking do Airbnb — elevando não só o volume, mas a qualidade das reservas.

### Princípio e Regra

- **Poda por Razão Relativa de Probabilidade Supera Contagem Fixa de Pins:** Quando a quantidade de pins no mapa for flexível, pode distratores fracos com um limite de razão relativa `p_max / p_min <= α` em vez de uma contagem fixa arbitrária ou limiar absoluto, calibrando `α` em varredura A/B online. *(As probabilidades de reserva variam drasticamente entre destinos, datas e especificidade da busca; um limite de razão relativa se adapta automaticamente a cada viewport enquanto protege o orçamento escasso de 1 a 4 cliques.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A atenção uniforme parte da premissa de que a atenção se distribui igualmente pelos pins exibidos no mapa.
- Figura 3 (pins distintos clicados por % de buscadores): ~39% clicam em 1 pin, 19% em 2, 12% em 3, 8% em 4, caindo para quase zero em 20 pins.
- O parâmetro `α` atua como limite superior para a razão entre a maior e a menor probabilidade de reserva ao selecionar pins; limites mais restritos elevam a probabilidade média de reserva dos pins exibidos.
- Figura 4 — resultados A/B online por configuração de `α`: `restricted` (+1,7% reservas não canceladas, +1,6% viagens 5 estrelas, -14% impressões médias até descoberta, -5,7% cliques médios até descoberta); `medium` (+1,1%, +1,0%, -9,6%, -2,5%); `relaxed` (+0,35%, +0,2%, -4,0%, -0,25%).
- Lançar a versão `restricted` gerou um dos maiores ganhos de reservas da história de ranking do Airbnb, elevando reservas de qualidade medidas por viagens 5 estrelas pós-estadia vs. controle.

**O que inferimos para engenharia:**
- Como `p_max / p_min <= α` é invariante de escala dentro de uma consulta, evita a fragilidade de um limiar absoluto global entre datas de alta demanda e buscas rurais esparsas, embora ainda dependa de probabilidades relativas bem calibradas dentro do viewport.
- Apertar `α` além do ponto ótimo acabaria invertendo os ganhos ao eliminar diversidade de preço, localização ou comodidades — motivo pelo qual o Airbnb testou uma varredura multiponto (`relaxed`, `medium`, `restricted`) e ainda aponta a representação da variedade completa como problema em aberto.

*O filtro de seleção de pins em Python abaixo é uma criação original traduzindo o limite de razão de probabilidade `α` do Airbnb com um piso de segurança de pins mínimos e registro de telemetria.*

### Exemplo Prático (Exemplo Criado para Ensino): Seletor de Pins por Razão de Probabilidade Alfa com Varredura A/B

- **Cenário:** Uma busca em mapa mobile retorna 60 anúncios disponíveis no viewport atual, mas 40 têm probabilidades de reserva de 10× a 50× menores que os candidatos de topo e poluem a tela.
- **Implementação:** Ordene os candidatos do viewport por `p_book` calibrado, calcule o corte dinâmico `p_floor = p_max / alpha`, mantenha os candidatos acima do piso (até `max_pins`, garantindo pelo menos `min_pins`) e rode um teste A/B de 3 braços (`restricted`, `medium`, `relaxed`).

```text
from dataclasses import dataclass

@dataclass
class Candidate:
    listing_id: str
    p_book: float  # Calibrated booking probability > 0

def select_map_pins(
    candidates: list[Candidate],
    alpha: float,          # Upper bound on p_max / p_min (smaller = more restricted)
    min_pins: int = 3,
    max_pins: int = 40,
) -> list[Candidate]:
    if not candidates:
        return []
    ranked = sorted(candidates, key=lambda c: c.p_book, reverse=True)
    p_max = ranked[0].p_book
    p_floor = p_max / alpha

    selected = [c for c in ranked if c.p_book >= p_floor]
    if len(selected) < min_pins:
        selected = ranked[:min_pins]
    return selected[:max_pins]
```

- **Resultado:** Concentra os 1 a 4 cliques de cada buscador nos anúncios de maior probabilidade, reduzindo impressões e cliques até a descoberta enquanto eleva reservas e qualidade pós-estadia.

### Como Aplicar Passo a Passo

1. Plote a distribuição empírica de pins distintos clicados por sessão de busca (como na Figura 3) para quantificar a escassez de atenção.
2. Verifique se o modelo de probabilidade de reserva/conversão está bem calibrado dentro de cada viewport (evitando picos superconfiantes de `p_max` que eliminariam tudo o resto).
3. Implemente o filtro de razão `p_max / p_min <= α` com uma salvaguarda de contagem mínima de pins para que consultas esparsas nunca exibam um mapa vazio.
4. Rode uma varredura A/B online com múltiplos braços (`relaxed`, `medium`, `restricted`) medindo conversão, qualidade tardia (`viagens 5 estrelas` ou baixa taxa de cancelamento/devolução), `impressões médias até descoberta` e `cliques médios até descoberta`.

- **Onde usar:** Superfícies de busca orientadas a mapa ou mapa em tela cheia (especialmente mapas mobile) onde a UI não impõe uma quantidade fixa de pins exibidos.
- **Quando evitar:** Layouts de tela dividida onde cada item de uma lista/grade acoplada exige um pin correspondente no mapa (use Atenção em Níveis / mini-pins), ou modos exploratórios de 'mostrar todo o inventário' onde o usuário espera cobertura exaustiva.
- **Verificação:** Confirme nas leituras de A/B que ambas as métricas de esforço de descoberta (`impressões até descoberta`, `cliques até descoberta`) caem em conjunto com ganhos positivos em conversão (`reservas não canceladas`) e qualidade tardia (`viagens 5 estrelas`).

### Trade-Offs

- **`α` mais restrito (`restricted`) vs. `α` mais relaxado (`relaxed`)?** Um `α` mais restrito trouxe ganhos progressivamente maiores nas quatro métricas (+1,7% vs. +0,35% em reservas, -14% vs. -4,0% em impressões), mas podar agressivamente anúncios de menor probabilidade reduz a amplitude e arrisca ocultar a escolha ideal de usuários com preferências incomuns.
- **Otimizar conversão imediata vs. acompanhar viagens 5 estrelas tardias?** Acompanhar viagens 5 estrelas pós-estadia alonga a janela de leitura do experimento frente a cliques/reservas, mas provou que restringir pins melhorou a qualidade do pareamento (+1,6% em viagens 5 estrelas) em vez de induzir reservas apressadas e insatisfatórias.

### Erros Comuns e Anti-Padrões

- Maximizar a densidade de pins no mapa achando que 'mais opções é sempre melhor', ignorando que ~39% dos buscadores clicam em apenas 1 pin e ~78% clicam em 4 ou menos.
- Usar um logit bruto não calibrado na razão `p_max / p_min <= α`, fazendo com que um único outlier extremo apague pins legítimos concorrentes.

### Conexões no Cérebro

- **[confirms] ai-engineering** (evaluate-ai-systems): Confirma o Cap. 4 de AIE: avaliações online sólidas combinam sucesso imediato da tarefa (reservas não canceladas), proxies de esforço (impressões/cliques até descoberta) e qualidade tardia do resultado (viagens 5 estrelas).
- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Demonstra a análise empírica de trade-offs do Cap. 15 de SAHP varrendo `α` em três regimes (`relaxed`, `medium`, `restricted`) para quantificar o impacto entre precisão e remoção de escolhas.

---

## 3. Atenção Visual em Níveis com Mini-Pins para Layouts de Contagem Fixa

- **Seção original:** Tiered user attention
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/airbnb-search-ranking-for-maps#tiered-attention-mini-pins

> **Em linguagem simples:** No desktop, o Airbnb exibe 18 anúncios em uma grade à esquerda e precisa mostrar os 18 pins correspondentes no mapa — logo, simplesmente remover pins fracos não é opção. Separar os pins em ovais regulares com preço versus mini-pins pequenos sem preço (que atraem ~8× menos cliques por design) restaurou a hierarquia de atenção e elevou reservas não canceladas em +0,7%, reduzindo impressões até descoberta em -21%.

### Teoria Completa e Raciocínio

A estratégia de poda sob atenção uniforme (`α`) funciona quando a interface permite remover pins de menor probabilidade — mas layouts reais de produto frequentemente impõem invariantes rígidos entre componentes. Na busca desktop do Airbnb (ilustrada por uma busca em Santorini na Figura 6), a tela pareia uma grade de `18` resultados à esquerda (com avaliações e diárias) a um mapa geográfico à direita, onde cada um desses 18 anúncios exige um pin correspondente no mapa. Como o número total de pins é fixo pelo contrato 1-para-1 entre card e pin, simplesmente limitar a contagem de pins não é uma opção.

Em sua segunda iteração de modelagem de atenção, o Airbnb resolveu essa restrição de contagem fixa fazendo co-design entre representação visual e modelo de ranking — separando os pins do mapa em dois níveis visuais distintos (Figura 5, mapa de São Francisco). Anúncios com as maiores probabilidades de reserva são exibidos como pins ovais regulares com preço (como `$172` em Pacific Heights ou `$673` no Mission), enquanto anúncios com probabilidades comparativamente menores são exibidos como ovais menores sem preço, chamados de `mini-pins`.

Por design, os mini-pins funcionam como um atenuador controlado de atenção visual: preservam a presença geográfica e a paridade entre card e mapa enquanto atraem taxas de cliques cerca de `8×` menores do que os pins regulares com preço. Em vez de depender de um decaimento de posição que não existe em mapas, a renderização em níveis fabrica sinteticamente atenção diferencial — canalizando os cliques escassos para os anúncios mais prováveis mesmo quando todos os 18 pins precisam permanecer visíveis.

No experimento A/B online (Figura 7), os pins em dois níveis geraram ganhos incrementais expressivos em layouts de contagem fixa: `Reservas não canceladas` subiram `+0,7%`, `Viagens 5 estrelas` subiram `+0,5%`, `Impressões médias até descoberta` caíram `-21%` e `Cliques médios até descoberta` caíram `-1,7%`. Chamou atenção a queda de `-21%` nas impressões médias até descoberta — maior até que os `-14%` da poda por `α` — mostrando quão fortemente a hierarquia visual reduz o esforço cognitivo de varredura em mapas cheios.

### Princípio e Regra

- **Faça Co-Design da Hierarquia Visual Como Alavanca de Primeira Classe do Ranking:** Quando a paridade de UI impedir descartar candidatos de baixa probabilidade, atribua níveis de saliência visual (ex.: pins com rótulo vs. mini-pins sem rótulo) guiados pelos scores de ranking para concentrar a atenção nos melhores candidatos. *(A proeminência visual (tamanho + rótulo de preço) cria uma razão de atenção quantificável (~8× de diferença de CTR) que recupera o direcionamento de atenção sem violar contratos de layout nem ocultar totalmente a oferta.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A atenção em níveis separa os pins do mapa em duas camadas: anúncios com maior probabilidade de reserva como pins ovais regulares com preço, e anúncios com menor probabilidade como ovais menores sem preço (`mini-pins`).
- Por design, mini-pins atraem menos atenção, com taxas de cliques cerca de 8× menores que pins regulares.
- A Figura 5 mostra São Francisco com pins regulares com preço (ex.: $172 em Pacific Heights, $673 no Mission) ao lado de pequenos mini-pins em branco.
- A busca desktop (Figura 6, Santorini) mostra 18 resultados em grade à esquerda onde cada um exige um pin no mapa à direita — logo a contagem é fixa e limitar o número de pins não é opção.
- Figura 7 — resultados A/B online para pins em níveis: reservas não canceladas +0,7%, viagens 5 estrelas +0,5%, impressões médias até descoberta -21%, cliques médios até descoberta -1,7%.

**O que inferimos para engenharia:**
- A renderização em níveis exige um contrato limpo entre backend e frontend: o serviço de ranking deve retornar um campo semântico explícito (como `pin_tier: 'primary' | 'mini'`) em vez de deixar heurísticas de frontend adivinharem quais anúncios merecem badge de preço.
- Os mini-pins suavizam parcialmente o risco de remoção de escolhas da poda rígida por `α`, pois anúncios de menor probabilidade continuam clicáveis no mapa se o hóspede der zoom ou olhar um bairro específico — ainda reduzindo a poluição visual.

*O contrato de API JSON e a regra de atribuição de níveis abaixo são criações originais mostrando como um backend de ranking pode expor níveis de atenção visual para um frontend desktop com lista e mapa.*

### Exemplo Prático (Exemplo Criado para Ensino): Contrato de Ranking Explícito `pin_tier` para Mapas Split-View de 18 Itens Fixos

- **Cenário:** Uma página de busca desktop renderiza 18 cards de imóveis à esquerda e exige 18 pins sincronizados no mapa à direita, gerando rótulos de preço sobrepostos e sobrecarga cognitiva.
- **Implementação:** Mantenha todos os 18 itens na resposta para preservar a paridade lista-mapa, mas marque cada pin com `pin_tier` (`price_pill` vs. `mini_pin`) usando o limiar relativo de probabilidade, promovendo temporariamente qualquer card em hover para `price_pill`.

```text
// Ranking API response payload for fixed 18-result desktop page
{
  "page_size": 18,
  "attention_policy": "two_tier_salience",
  "items": [
    { "id": "lst_901", "p_book": 0.084, "price": "$172", "pin_tier": "price_pill" },
    { "id": "lst_902", "p_book": 0.071, "price": "$673", "pin_tier": "price_pill" },
    { "id": "lst_915", "p_book": 0.011, "price": "$245", "pin_tier": "mini_pin" }
  ]
}

// Tier rule (backend-owned, A/B configurable):
// pin_tier = (item.p_book >= p_max / tier_alpha) ? "price_pill" : "mini_pin"
// Empirical calibration check: CTR(price_pill) / CTR(mini_pin) ~ 8x
```

- **Resultado:** Preserva a paridade estrita de 18 cards para 18 pins no desktop enquanto corta a poluição visual (-21% em impressões até descoberta) e direciona cliques aos anúncios de maior conversão.

### Como Aplicar Passo a Passo

1. Audite todas as superfícies pareadas de lista + mapa para identificar invariantes de contagem fixa na UI (como a grade desktop de 18 cards do Airbnb).
2. Colabore com design de produto para criar um token secundário claramente diferenciado (menor área, sem texto de preço) e verifique empiricamente a razão de atenuação de atenção na telemetria.
3. Exponha `pin_tier` diretamente do serviço de ranking (não em regras CSS fixas no frontend) para que times de ML possam testar cortes de nível em A/B com segurança.
4. Garanta que hover/foco no card da grade à esquerda destaque o mini-pin correspondente para que usuários inspecionando o card #15 nunca sintam que o mapa está quebrado.

- **Onde usar:** Busca desktop em tela dividida, interfaces paginadas de lista + mapa ou mapas urbanos densos onde todo o inventário precisa continuar clicável sem sobrecarregar a visão com badges de texto.
- **Quando evitar:** Mapas esparsos com apenas 3 a 5 anúncios no total (rebaixar pins para pontos sem rótulo adiciona atrito onde não há poluição visual) ou mapas críticos de acessibilidade sem leitura de preço por teclado/hover.
- **Verificação:** Verifique em logs reais que os pins principais com preço alcançam clara separação de CTR sobre mini-pins (o Airbnb observou ~8×), que todos os 18 cards desktop continuam vinculados a um pin e que `impressões até descoberta` caem enquanto reservas e viagens 5 estrelas sobem.

### Trade-Offs

- **Dois níveis (pins com preço + mini-pins) vs. três ou mais tamanhos visuais?** Uma distinção binária (pílula com preço vs. mini-pin sem rótulo) é imediatamente legível e já entrega ~8× de diferença de CTR; adicionar tamanhos intermediários arrisca ruído visual e confusão na leitura de preços.
- **Ocultar o preço nos mini-pins vs. exibir pins com preço esmaecido/cinza?** Remover o rótulo de preço reduz drasticamente tanto a área ocupada (evitando sobreposição) quanto o custo cognitivo de varredura (-21% em impressões até descoberta), ao custo de exigir um hover ou clique para conferir a diária do mini-pin.

### Erros Comuns e Anti-Padrões

- Aplicar poda rígida de pins (`α`) cegamente na busca desktop em tela dividida, quebrando a correspondência 1-para-1 entre os 18 cards da esquerda e o mapa.
- Tratar o estilo visual dos pins como decisão puramente estética de frontend desacoplada dos scores de ranking de ML e da experimentação A/B online.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (contracts): Ilustra o Cap. 13 de SAHP (Contratos): o invariante de 18 cards para 18 pins no desktop é um contrato explícito de UI/API que restringe a poda no backend e exige um contrato semântico mais rico (`pin_tier`).
- **[updates] ai-engineering** (ai-architecture-user-feedback): Atualiza o Cap. 10 de AIE demonstrando co-design UI-ML: tokens de saliência visual (`mini-pins` com CTR ~8× menor) funcionam como pesos programáveis de atenção dentro da interface.

---

## 4. Decaimento Espacial de Atenção 2D, Recentralização Ótima do Mapa e Desafios Abertos

- **Seção original:** Discounted user attention & Conclusion
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/airbnb-search-ranking-for-maps#spatial-discounted-attention-recentering

> **Em linguagem simples:** A atenção do usuário não é uniforme no mapa — o CTR atinge o pico perto do centro (~0,19 no mobile, ~0,17 levemente acima e à esquerda no desktop) e cai fortemente nas bordas e cantos. Avaliar uma grade de centros candidatos e deslocar o mapa para aproximar os anúncios mais prováveis do centro elevou reservas não canceladas em +0,27% e reduziu movimentos manuais no mapa em -1,5% — deixando a representação de toda a oferta como trabalho futuro.

### Teoria Completa e Raciocínio

Na iteração final de modelagem, o Airbnb abandonou a premissa simplificadora de que a atenção dentro de um nível de pin é espacialmente uniforme e mediu como a taxa de cliques varia ao longo das coordenadas 2D do viewport do mapa. Os mapas de calor espaciais de CTR para ambas as plataformas (Figura 8) revelaram um desconto espacial forte e sistemático: no **aplicativo mobile**, o CTR dos pins atinge pico de cerca de `0,19` em uma faixa ampla ao redor do centro do mapa, caindo em direção às bordas e chegando ao mínimo nos cantos; no **aplicativo desktop**, o pico de CTR é de cerca de `0,17` em uma área ampla levemente acima e à esquerda do centro (refletindo a transição natural do olhar a partir da grade de anúncios à esquerda), também decaindo para bordas e cantos.

Uma vez medido o decaimento espacial de atenção, o próprio enquadramento do viewport vira uma alavanca de otimização. Em vez de deixar o mapa estaticamente centralizado em uma caixa geográfica — onde mar vazio ou áreas de baixa demanda ocupam o centro de alto CTR enquanto os melhores anúncios ficam espremidos em um canto de baixo CTR — o Airbnb projetou um algoritmo de recentralização ótima do mapa (ilustrado em quatro painéis costeiros na Figura 9): `(a) Initial selection` parte da seleção inicial de pins de preço na região; `(b) Evaluate potential centers` sobrepõe uma grade discreta 2D de coordenadas candidatas de centro sobre o mapa; `(c) Locate optimal center` pontua cada ponto da grade e escolhe a coordenada (marcada em vermelho) mais próxima dos anúncios com maiores probabilidades de reserva; e `(d) Update center` desloca o viewport do mapa para que esse ponto ótimo seja o novo centro.

Testado em experimento A/B online, o algoritmo de recentralização ótima elevou as `reservas não canceladas` em `+0,27%` sobre as melhorias anteriores. De forma igualmente reveladora, gerou uma redução de `-1,5%` nos `movimentos de mapa` (arrastos/reposicionamentos manuais), fornecendo evidência comportamental direta de que os hóspedes precisaram de menos esforço físico para usar o mapa e encontrar boas opções.

Ao concluir, os autores destacam a lição central: usuários interagem com mapas de modo fundamentalmente distinto de listas, e refinar progressivamente o modelo de atenção (uniforme → em níveis → espacialmente descontado) gerou ganhos cumulativos reais para os hóspedes. Ainda assim, registram de forma transparente um desafio central que permanece sem solução para trabalho futuro: *como representar toda a amplitude de anúncios disponíveis no mapa?* (equilibrando foco de atenção com diversidade completa de oferta). Os detalhes técnicos e matemáticos completos foram publicados no artigo científico do Airbnb na conferência **KDD ’24**.

### Princípio e Regra

- **Trate o Enquadramento da Câmera/Viewport Como Parte do Objetivo de Ranking:** Meça mapas de calor espaciais de CTR 2D específicos por plataforma e otimize o centro inicial do mapa sobre uma grade discreta de candidatos para que itens de alta probabilidade caiam na zona de pico de atenção. *(Centroides geográficos frequentemente caem sobre água, parques ou zonas de baixa intenção; alinhar o centro do viewport à demanda ponderada por probabilidade eleva conversões e reduz atrito de arraste.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Mapas de calor de CTR espacial (Figura 8): aplicativo mobile tem pico de ~0,19 em área ampla ao redor do centro, caindo para bordas e mínimo nos cantos; aplicativo desktop tem pico de ~0,17 em área ampla levemente acima e à esquerda do centro, também caindo para bordas e cantos.
- Algoritmo de recentralização (Figura 9): (a) seleção inicial de pins na costa, (b) avaliar grade de centros potenciais sobre o mapa, (c) localizar centro ótimo (marcado em vermelho) mais próximo dos anúncios mais prováveis de reserva, (d) mover o mapa para esse novo centro.
- Impacto em experimento A/B online: +0,27% em reservas não canceladas e redução de -1,5% em movimentos de mapa (indicando menor esforço dos buscadores).
- Desafio não resolvido de trabalho futuro declarado explicitamente na Conclusão: 'como representar toda a amplitude de anúncios disponíveis no mapa?'.
- Detalhes técnicos completos publicados no artigo científico do Airbnb na conferência KDD ’24.

**O que inferimos para engenharia:**
- Avaliar uma grade discreta enxuta de centros candidatos (ex.: 8×8 = 64 pontos) sobre dezenas de anúncios pontuados leva microssegundos em memória — tornando a recentralização ótima segura para latência no caminho síncrono de busca sem otimização contínua pesada.
- Observe a assimetria entre plataformas na Figura 8: o pico de CTR no desktop desloca-se levemente para cima e à esquerda do centro geométrico (em direção à grade de cards à esquerda), indicando que kernels espaciais específicos por plataforma (`W_mobile(dx, dy)` vs. `W_desktop(dx, dy)`) podem superar um único kernel radial simétrico.
- A recentralização deve ser aplicada apenas no enquadramento inicial ou iniciado pelo sistema — nunca brigando com um arraste ou zoom manual explícito do usuário.

*A rotina discreta de busca em grade para recentralização ótima do mapa abaixo é uma criação original ilustrando o algoritmo de 4 passos da Figura 9 com pesos de atenção espacial sensíveis à plataforma.*

### Exemplo Prático (Exemplo Criado para Ensino): Centralização Ótima de Mapa via Busca em Grade Discreta com Kernel por Plataforma

- **Cenário:** Uma busca costeira (como Oia, Santorini) centraliza a caixa geográfica sobre o mar aberto, empurrando o agrupamento de anúncios de maior probabilidade de reserva para o canto superior esquerdo, onde o CTR é mínimo.
- **Implementação:** Sobreponha uma grade candidata `N×N` sobre os limites do viewport atual, calcule a utilidade esperada de reserva ponderada por atenção para cada centro candidato usando o decaimento empírico de CTR por plataforma (`mobile` centrado vs. `desktop` levemente acima-esquerda) e mova o centro inicial para o ponto argmax da grade (sem sobrescrever caso o usuário tenha arrastado manualmente).

```text
import math

def attention_weight(dx: float, dy: float, platform: str) -> float:
    # Empirical spatial peak offset: mobile ~ (0, 0), desktop slightly up-left
    ox, oy = (-0.08, -0.06) if platform == "desktop" else (0.0, 0.0)
    dist2 = (dx - ox) ** 2 + (dy - oy) ** 2
    peak = 0.17 if platform == "desktop" else 0.19
    return peak * math.exp(-3.0 * dist2)

def find_optimal_center(listings, bbox, platform="mobile", grid_n=8):
    # bbox = (x_min, x_max, y_min, y_max); listings = [(x, y, p_book), ...]
    x0, x1, y0, y1 = bbox
    w, h = max(x1 - x0, 1e-6), max(y1 - y0, 1e-6)
    best_center, best_score = ((x0 + x1) / 2, (y0 + y1) / 2), -1.0

    for i in range(grid_n):
        cx = x0 + (i + 0.5) * w / grid_n
        for j in range(grid_n):
            cy = y0 + (j + 0.5) * h / grid_n
            score = sum(
                p_book * attention_weight((lx - cx) / w, (ly - cy) / h, platform)
                for lx, ly, p_book in listings
            )
            if score > best_score:
                best_score, best_center = score, (cx, cy)
    return best_center
```

- **Resultado:** Desloca o viewport do mar vazio diretamente para o agrupamento de anúncios de maior probabilidade em microssegundos, elevando reservas (+0,27%) e reduzindo arrastos manuais no mapa (-1,5%).

### Como Aplicar Passo a Passo

1. Registre coordenadas normalizadas dos pins no viewport `(norm_x, norm_y) ∈ [0, 1]²` e cliques separadamente para mobile e desktop para construir mapas de calor empíricos de CTR espacial.
2. Ajuste curvas de decaimento de atenção espacial por plataforma (capturando o pico central no mobile vs. pico levemente acima e à esquerda no desktop e a queda nos cantos).
3. Execute uma busca rápida em grade discreta de centros candidatos na carga inicial da busca (antes de qualquer arraste manual do usuário) para maximizar a probabilidade de reserva ponderada por atenção.
4. Avalie o impacto em A/B online tanto em conversão (`reservas não canceladas`) quanto em atrito de interação (`movimentos no mapa`), monitorando diversidade geográfica para não isolar bairros secundários.

- **Onde usar:** Enquadramento inicial do viewport em buscas geográficas — especialmente cidades costeiras, ilhas, polos de transporte ou mercados urbanos assimétricos onde o centroide geométrico cai em áreas sem oferta ou inabitáveis.
- **Quando evitar:** Depois que o usuário arrastou, deu zoom ou fixou explicitamente um ponto de referência/endereço (sobrescrever a câmera controlada pelo usuário quebra a confiança e causa saltos desorientadores na tela).
- **Verificação:** Confirme que os mapas de calor de CTR espacial são calculados por plataforma, verifique zero sobrescritas de viewport após eventos manuais de arraste/zoom e cheque se testes A/B online reduzem `movimentos no mapa` enquanto elevam conversão.

### Trade-Offs

- **Recentralizar agressivamente no cluster de maior probabilidade vs. preservar contexto geográfico amplo?** Puxar o centro para o agrupamento de maior probabilidade eleva reservas (+0,27%) e reduz movimentos no mapa (-1,5%), mas deslocar demais pode jogar bairros econômicos ou periféricos para fora da tela — reforçando o desafio aberto do Airbnb de representar toda a variedade de anúncios.
- **Busca discreta em grade candidata vs. otimização espacial contínua exata?** Uma grade discreta fixa (Figura 9b) é simples, determinística, tem custo de CPU limitado e lida trivialmente com geometrias costeiras não convexas ou multicentros onde gradiente descendente pode travar em ótimos locais ruins.

### Erros Comuns e Anti-Padrões

- Recentralizar o mapa automaticamente depois que o usuário arrasta ou dá zoom de forma explícita, brigando com a intenção do usuário.
- Reutilizar um único mapa de atenção simétrico centrado para mobile e desktop sem medir o deslocamento para cima e à esquerda do CTR no desktop em tela dividida.

### Conexões no Cérebro

- **[updates] ai-engineering** (ai-architecture-user-feedback): Mostra como telemetria de interação implícita (`movimentos no mapa` e coordenadas 2D de clique) fecha o ciclo entre UX espacial e otimização de ranking.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirma o Cap. 6 de FSA2 sobre usar métricas comportamentais concretas e específicas de domínio (`movimentos no mapa`, `impressões até descoberta`, `viagens 5 estrelas`) para governar a evolução do sistema.

---

## Diagramas e Modelos Visuais

### Figures 8 & 9 (Spatial CTR Heatmaps + 4-Step Re-centering) — Mapas de Calor de Decaimento Espacial de CTR 2D e Recentralização Ótima em Grade

- **O que mostra:** Topo: intensidade empírica de CTR dos pins por coordenada no viewport no mobile (pico ~0,19 no centro amplo) e desktop (pico ~0,17 levemente acima e à esquerda), decaindo nas bordas e cantos. Base: fluxo em 4 passos do Airbnb deslocando um cluster costeiro fora de centro para a zona central de alto CTR.
- **Como ler:** Compare os dois mapas de calor (`##` = pico de CTR, `..` = queda nas bordas/cantos) para ver por que o desktop desloca o pico para cima-esquerda perto da grade de cards; depois leia os painéis (a)->(d) da esquerda para a direita para acompanhar como a avaliação em grade move os melhores anúncios para a zona de pico.
- **Insight central:** Como os cantos recebem atenção mínima tanto no mobile quanto no desktop, recentralizar o viewport inicial via busca em grade discreta eleva reservas não canceladas (+0,27%) enquanto reduz movimentos manuais no mapa (-1,5%).

```text
FIGURE 8 — EMPIRICAL PIN CTR BY MAP COORDINATE
  Mobile App (Peak ~0.19 centered)     Desktop App (Peak ~0.17 up-left)
  +-----------------------------+      +-----------------------------+
  | ..  ..  --  --  --  ..  ..  |      | ..  --  ++  ++  --  ..  ..  |
  | ..  --  ++  ##  ++  --  ..  |      | --  ++  ##  ##  ++  --  ..  |
  | --  ++  ##  ##  ##  ++  --  |      | --  ++  ##  ++  ++  --  ..  |
  | ..  --  ++  ##  ++  --  ..  |      | ..  --  ++  ++  --  ..  ..  |
  | ..  ..  --  --  --  ..  ..  |      | ..  ..  --  --  ..  ..  ..  |
  +-----------------------------+      +-----------------------------+
  Legend: ## peak (~0.19 / ~0.17) | ++ mid | -- low edge | .. lowest corner

FIGURE 9 — 4-STEP OPTIMAL MAP RE-CENTERING (+0.27% bookings, -1.5% map moves)
  (a) Initial Pins    (b) Candidate Grid   (c) Optimal Center   (d) Updated Map
  +--------------+    +--+--+--+--+--+     +--+--+--+--+--+     +--------------+
  | [$290][$196] |    |  |  |  |  |  |     | [$290][$196] |     |              |
  |[$370] [$275] | -> +--+--+--+--+--+ ->  +--+--[*]--+---+ ->  |  [$290][$196]|
  |    (water)   |    |  |  |  |  |  |     |[$370] [$275] |     | [$370] [$275]|
  |    (water)   |    +--+--+--+--+--+     |    (water)   |     |   (centered) |
  +--------------+    Evaluate grid pts    [*] Closest to top   High-p_book in
                                           p_book cluster       peak CTR zone
```

### Figures 1, 3, 4, 5 & 7 (Attention Evolution Pipeline) — Do Decaimento de Ranking em Lista 1D aos Três Estágios de Atenção em Mapas 2D

- **O que mostra:** Contrasta o decaimento de CTR em listas (1,0 -> 0,13) e o orçamento escasso de cliques em mapas (39% clicam 1 pin, 78% <=4) com as três intervenções progressivas de ranking em mapas do Airbnb e seus impactos em A/B online.
- **Como ler:** Leia de cima para baixo para acompanhar como cada iteração remove uma premissa simplificadora — partindo de atenção uniforme (poda por α), adicionando níveis visuais quando o desktop fixa 18 pins (mini-pins) e encerrando com desconto espacial por coordenada (recentralização).
- **Insight central:** Cada refinamento do modelo de atenção destrava uma alavanca de engenharia ortogonal (seleção de pins -> saliência visual -> enquadramento do viewport) com ganhos cumulativos em reservas, viagens 5 estrelas e menor esforço do usuário.

```text
WHY LIST RANKING BREAKS ON MAPS
  List CTR (Fig 1): Rank 0 [1.00] > Rank 1 [0.63] > Rank 2 [0.50] > ... > Rank 15 [0.13]
  Map Clicks (Fig 3): 1 pin [39%] | 2 [19%] | 3 [12%] | 4 [8%] | ... -> ~0% by 20 pins

                    PROGRESSIVE MAP ATTENTION ARCHITECTURE
  +-----------------------------------------------------------------------------+
  | STAGE 1: Uniform Attention -> Bound p_max / p_min <= alpha                  |
  |   Lever : Prune low-probability pins when pin count is flexible             |
  |   A/B   : +1.7% bookings | +1.6% 5-star | -14% impr. | -5.7% clicks (restr.)|
  +-------------------------------------+---------------------------------------+
                                        v
  +-----------------------------------------------------------------------------+
  | STAGE 2: Tiered Attention -> Regular Price Pins vs. Blank Mini-Pins (~8x CTR)|
  |   Lever : Engineer visual salience when desktop fixes 18 cards = 18 pins    |
  |   A/B   : +0.7% bookings | +0.5% 5-star | -21% impr. | -1.7% clicks         |
  +-------------------------------------+---------------------------------------+
                                        v
  +-----------------------------------------------------------------------------+
  | STAGE 3: Discounted Spatial Attention -> Grid-Search Optimal Re-centering   |
  |   Lever : Align top booking-probability cluster with center CTR peak        |
  |   A/B   : +0.27% bookings | -1.5% map moves | Open goal: full supply range  |
  +-----------------------------------------------------------------------------+
```

## Modelos Progressivos de Atenção em Mapas e Resultados de Experimentos A/B Online

| Estágio do Modelo de Atenção | Mecanismo de Ranking / UI | Restrição Principal Resolvida | Reservas Não Canceladas e Viagens 5 Estrelas | Impacto em Descoberta e Esforço |
| --- | --- | --- | --- | --- |
| Baseline (Ordenação de Lista em Mapas) | Ordenar por probabilidade de reserva; exibir pins com estilo oval uniforme | Assume decaimento de CTR por posição (1,0 -> 0,13); quebra em pins 2D sem ordem | Baseline de controle | Alta poluição de pins dilui o orçamento escasso de 1–4 cliques |
| Estágio 1: Atenção Uniforme (limite α) | Limite superior α na razão máx/mín de probabilidade (restrito / médio / relaxado) | Cliques escassos (39% clicam 1 pin, ~0% em 20) quando a contagem é flexível | Restrito: +1,7% / +1,6% \| Médio: +1,1% / +1,0% \| Relaxado: +0,35% / +0,2% | Impr. até descoberta: -14% / -9,6% / -4,0% \| Cliques: -5,7% / -2,5% / -0,25% |
| Estágio 2: Atenção em Níveis (Mini-Pins) | Pins ovais regulares com preço vs. mini-pins menores sem preço (CTR ~8× menor) | Grade fixa de 18 cards no desktop exigindo 18 pins correspondentes no mapa | +0,7% reservas não canceladas \| +0,5% viagens 5 estrelas | -21% impressões médias até descoberta \| -1,7% cliques médios até descoberta |
| Estágio 3: Atenção Espacial Descontada | Busca discreta em grade de 4 passos movendo o centro para pins mais prováveis | Decaimento espacial de CTR do pico (~0,19 centro mobile; ~0,17 acima-esq. desktop) aos cantos | +0,27% reservas não canceladas | -1,5% movimentos no mapa (menor esforço manual de arraste) |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#ai-architecture-user-feedback** (2026-02-25): Demonstra em fev/2026 que o desempenho de ranking de ML é inseparável da geometria de atenção da interface: migrar de listas 1D para mapas 2D invalida a ordenação por decaimento de posição e exige co-design de limites de seleção (α), níveis visuais (mini-pins com CTR ~8× menor) e centralização do viewport com base em telemetria implícita de cliques e arrastes.
- **[CONFIRMS] ai-engineering#evaluate-ai-systems** (2026-02-25): Confirma o Cap. 4 de AIE ao exibir avaliação online multidimensional em produção: combinar conversão imediata (reservas não canceladas) com qualidade tardia de satisfação (viagens 5 estrelas) e proxies de esforço (impressões/cliques até descoberta e movimentos no mapa) comprova valor real ao hóspede.
- **[CONFIRMS] philosophy-design#different-layer-different-abstraction** (2026-02-25): Confirma o princípio do Cap. 7 de Ousterhout: reutilizar uma abstração de ranking de lista 1D sem adaptação em uma camada de mapa 2D vaza premissas inválidas de decaimento por posição; criar abstrações próprias de mapa (limites α, níveis visuais, centralização espacial) gerou um dos maiores ganhos de reservas da história do Airbnb.
- **[CONFIRMS] arch-hard-parts#build-your-own-trade-off-analysis** (2026-02-25): Confirma o Cap. 15 de SAHP por varreduras empíricas de trade-off: apertar α eleva reservas (+1,7%) e viagens 5 estrelas (+1,6%) ao custo de reduzir a oferta visível, e quando o contrato fixo de 18 cards no desktop proíbe podar pins, a camada visual de mini-pins resolve a restrição (+0,7% reservas, -21% impressões).
