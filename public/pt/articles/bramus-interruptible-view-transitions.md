# ART-44 · Tornando View Transitions Interrompíveis com Animações Aditivas Relativas

> Como composição aditiva relativa ao destino na WAAPI, trilhas separadas de geometria em pseudo-elementos e clones ocultos de estilo tornam View Transitions redirecionáveis com fluidez hoje.

- **Autor / Organização:** Bramus Van Damme · Bramus Van Damme
- **Publicado em:** 2026-12-20
- **Trilha:** Prática de Engenharia
- **Fonte Original:** https://www.bram.us/2026/12/20/retargetable-view-transitions/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/bramus-interruptible-view-transitions
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 10/12 extracted (1 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Por padrão, chamar `document.startViewTransition()` enquanto uma transição anterior ainda está rodando faz o navegador pular imediatamente a transição ativa para o estado final antes de capturar o próximo snapshot, gerando saltos bruscos em interações rápidas — e soluções ingênuas de cancelar e reiniciar matam a velocidade e criam curvas secas e artificiais.
- **Público-alvo:** Engenheiros frontend, engenheiros de UI e design systems, especialistas em plataforma web e designers de interação que constroem transições de estado frequentes com a View Transitions API e a Web Animations API (WAAPI).
- **Argumento central:** View Transitions interrompíveis (redirecionáveis) que preservam momento podem ser alcançadas em userland hoje — enquanto não chega o suporte nativo nos navegadores — empilhando animações WAAPI relativas ao destino com `composite: "add"` em pseudo-elementos de geometria separados (`translate()` em `::view-transition-group()` e `scale()` em `::view-transition-image-pair()`), lendo a geometria em voo via `CSSPseudoElement#getBoxQuads()` (com fallback em elementos espelho ocultos) e espelhando propriedades não posicionais (`background-color`, `opacity`) em clones leves ocultos cujos valores computados são aplicados antes da captura do snapshot.
- **Progressão:** O artigo apresenta a limitação padrão de salto instantâneo do `document.startViewTransition()`, percorre quase três anos de evolução de protótipos de palestra até o pacote `view-transitions-toolkit/retargetable`, mostra uma demo no CodePen com quatro cenários e câmera lenta em ¼×, detalha a arquitetura de keyframes aditivos relativos, geometria separada, `getBoxQuads()` e clones ocultos, e conclui com a API enxuta `startRetargetableViewTransition`.

### Como Explicar para Humanos

Pense em redirecionar uma bola rolando em vez de teletransportá-la. View Transitions padrão teletransportam a bola direto para o alvo A no instante em que você clica em B. Cancelar e recomeçar do meio do caminho freia a bola de golpe e cria uma quina seca. Animações aditivas relativas mantêm o impulso antigo desacelerando suavemente enquanto somam um novo impulso do alvo antigo até o novo — fazendo a bola curvar naturalmente para B sem perder momento.

### Como Operacionalizar em LLMs

Aplique este padrão sempre que implementar View Transitions rapidamente interrompíveis ou avaliar bibliotecas de transição no navegador: nunca cancele animações de geometria em andamento para reiniciar do meio; em vez disso, empilhe animações WAAPI relativas ao destino (`composite: "add"`, animando o delta entre o retângulo de layout discreto anterior e o novo destino até `0`), separe `transform: translate()` em `::view-transition-group()` de `transform: scale()` em `::view-transition-image-pair()`, leia a geometria viva via `CSSPseudoElement#getBoxQuads()` com fallback em espelhos ocultos e espelhe propriedades não posicionais (`background-color`, `opacity`) em clones ocultos aplicados imediatamente antes do snapshot.

## Princípios Centrais

- **Redirecione Somando Momento, Nunca Pulando ou Cancelando:** Preservar movimento fluido sob interrupções rápidas exige manter as animações em andamento e compor novos deltas relativos ao destino com `composite: "add"`, em vez de pular para o fim ou cancelar no meio do caminho.
- **Expresse Keyframes como Deltas Relativos ao Destino até Zero:** Quando cada animação aditiva empilhada vai de `(retângulo discreto anterior - novo destino)` até `0`, todas as animações ativas convergem exatamente para o último destino de layout sem deslocamento residual.
- **Separe Composição de Geometria da Continuidade de Estilos Não Posicionais:** Separe posição (`translate` em `::view-transition-group()`) e tamanho (`scale` em `::view-transition-image-pair()`) como transformações aditivas, enquanto espelha estilos não posicionais (`background-color`, `opacity`) em um clone oculto aplicado logo antes do próximo snapshot.
- **Adote Leitura Moderna de Pseudo-Elementos com Fallback Elegante:** Leia a geometria viva em voo diretamente via `CSSPseudoElement#getBoxQuads()` quando o navegador suportar, e faça fallback transparente para elementos espelho ocultos onde ainda não houver suporte — escondendo a complexidade atrás de um único ponto de entrada.

---

## 1. Por Que View Transitions Nativas Saltam na Interrupção e os 3 Anos até um Pacote Reutilizável

- **Seção original:** Introduction & From hack to packaged up function
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/bramus-interruptible-view-transitions#default-view-transition-snap-and-evolution

> **Em linguagem simples:** Chamar `document.startViewTransition()` enquanto uma transição já está acontecendo força o navegador a adiantar a animação ativa para o estado final antes do próximo snapshot. Após quase três anos refinando protótipos de palestras, Bramus empacotou uma solução moderna pronta para uso em `view-transitions-toolkit/retargetable`.

### Teoria Completa e Raciocínio

A View Transitions API nativa segue um ciclo estrito de snapshots discretos: quando `document.startViewTransition()` é chamado enquanto uma transição ainda está em execução, o navegador pula imediatamente a transição ativa direto para o estado final antes de capturar o snapshot antigo da nova transição. Em interfaces onde usuários clicam rápido — filtrando listas, clicando em alvos interativos, embaralhando cartões ou disparando entradas e saídas sobrepostas — esse salto imediato aparece como um teletransporte visual brusco em vez de um redirecionamento físico fluido.

Bramus destaca que tornar View Transitions interrompíveis — ou, de forma mais precisa, **redirecionáveis (retargetable)** — tem sido um dos principais pedidos dos desenvolvedores desde o primeiro dia da API. A distinção de termo importa: usuários não querem apenas que a animação pare abruptamente; querem que a transição em andamento mude de curso suavemente rumo ao novo estado do DOM enquanto aguardam uma implementação nativa na plataforma.

Em vez de deixar desenvolvedores copiando demos frágeis de palestras, Bramus passou quase três anos iterando sobre o protótipo mostrado originalmente em suas apresentações sobre View Transitions. O trabalho recebeu uma limpeza completa e uma atualização moderna — incluindo suporte à futura API `CSSPseudoElement#getBoxQuads()` — e saiu de pens avulsos para um ponto de entrada dedicado de pacote: `view-transitions-toolkit/retargetable` (publicado no npm em `view-transitions-toolkit`, escrito por Bramus como Chrome Developer Relations Engineer no Google, com artigo sob CC BY 4.0 e exemplos sob licença MIT).

### Princípio e Regra

- **Empacote Contornos da Plataforma Atrás de uma Fronteira Reversível:** Quando uma capacidade muito demandada do navegador ainda não tem suporte nativo, consolide protótipos espalhados em um módulo versionado de interface limpa que adote padrões emergentes (`getBoxQuads()`) progressivamente e possa futuramente delegar à API nativa. *(Hacks copiados e colados divergem entre bases de código e prendem times a fallbacks obsoletos, enquanto um wrapper limpo encapsula a mecânica do polyfill e preserva um caminho fácil de migração.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Por padrão, chamar `document.startViewTransition()` enquanto outra transição ainda está rodando faz o navegador pular imediatamente a transição ativa para o estado final antes de capturar o próximo snapshot.
- Tornar View Transitions interrompíveis (ou melhor dizendo: redirecionáveis) tem sido um dos principais pedidos de desenvolvedores desde o primeiro dia.
- Bramus trabalhou nesse problema por quase três anos após demonstrar um protótipo inicial hackeado em palestras anteriores sobre View Transitions.
- A versão limpa e modernizada adiciona suporte à futura API `CSSPseudoElement#getBoxQuads()` e é distribuída em `view-transitions-toolkit/retargetable` no npm em vez de pens isolados.
- Contexto do autor: Bramus Van Damme (desenvolvedor frontend da Bélgica, Chrome Developer Relations Engineer no Google, descobriu view-source aos 14 anos em 1997); texto sob CC BY 4.0 e códigos sob licença MIT.

**O que inferimos para engenharia:**
- Usar um wrapper adaptador ao redor das transições de mutação do DOM no código da aplicação garante que, quando os navegadores entregarem suporte nativo a View Transitions redirecionáveis, os times possam trocar a implementação em um único arquivo sem reescrever os pontos de chamada.
- O intervalo de três anos entre o protótipo inicial e o pacote no npm evidencia o quão sutis são a medição de pseudo-elementos em voo e a continuidade de estilos não posicionais frente a demos simples de um único elemento.

*O adaptador de transição com feature flag abaixo é uma criação original mostrando como uma aplicação encapsula `startRetargetableViewTransition` de forma limpa para aprimoramento progressivo e futura migração nativa.*

### Exemplo Prático (Exemplo Criado para Ensino): Adaptador Reversível de Transição na Aplicação com Guarda de Movimento Reduzido

- **Cenário:** Um time de produto quer View Transitions redirecionáveis para interações rápidas de abas/cartões hoje, mantendo acessibilidade de movimento reduzido e uma troca em arquivo único quando o suporte nativo chegar.
- **Implementação:** Centralize todas as transições interativas atrás de um adaptador enxuto `runStateTransition()` que respeita `prefers-reduced-motion`, delega para `startRetargetableViewTransition` quando disponível e faz fallback direto para `update()` em ambientes sem suporte.

```text
import { startRetargetableViewTransition } from "view-transitions-toolkit/retargetable";

export function runStateTransition({ elements, update, duration = 400 }) {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced || typeof document.startViewTransition !== "function") {
    update();
    return;
  }
  // Single seam to swap once native retargetable View Transitions ship
  startRetargetableViewTransition({
    elements,
    animation: { duration, easing: "cubic-bezier(0.3333, 1, 0.6667, 1)" },
    update,
  });
}
```

- **Resultado:** Cliques rápidos produzem movimento redirecionado suave imediatamente, preferências de acessibilidade são respeitadas e nenhum componente da aplicação fica acoplado aos detalhes internos do polyfill.

### Como Aplicar Passo a Passo

1. Audite cada chamada a `document.startViewTransition()` onde usuários podem disparar ações sobrepostas mais rápido que a duração da animação (ex.: <400 ms entre cliques).
2. Encapsule essas transições interativas atrás de um único helper na aplicação delegando para `view-transitions-toolkit/retargetable`.
3. Teste cliques rápidos sobrepostos com a reprodução desacelerada (ex.: ¼×) para confirmar que o salto imediato para o estado final foi eliminado.
4. Documente essa fronteira em um ADR para que o time possa remover ou trocar o polyfill assim que View Transitions redirecionáveis nativas chegarem aos navegadores-alvo.

- **Onde usar:** Transições interativas de alta frequência em SPAs (grades com filtros, indicadores móveis, seletores clicáveis, gavetas ou cartões alternados rapidamente) onde o usuário interrompe animações em andamento.
- **Quando evitar:** Navegações entre documentos (MPA) ou transições de página inteira pouco frequentes em que o usuário raramente sobrepõe gatilhos e o `document.startViewTransition()` nativo já basta.
- **Verificação:** Dispare três mutações de estado em rápida sucessão (<150 ms entre si) com a reprodução em ¼× e confirme que o elemento nunca teletransporta para estados finais intermediários.

### Trade-Offs

- **Adotar `view-transitions-toolkit/retargetable` em userland hoje vs. esperar suporte nativo dos navegadores?** Usar o toolkit entrega UX fluida imediatamente nos navegadores atuais, ao custo de uma pequena dependência em runtime e registro explícito de elementos/propriedades até que a especificação nativa chegue.
- **Envolver todas as View Transitions globalmente vs. ativar redirecionamento apenas em superfícies interativas de alta interrupção?** Adoção direcionada evita overhead desnecessário de espelhos/clones em transições estáticas enquanto entrega o máximo de responsividade percebida onde cliques rápidos realmente acontecem.

### Erros Comuns e Anti-Padrões

- Deixar `document.startViewTransition()` puro em controles clicados rapidamente assumindo que o usuário vai esperar 400 ms entre cliques.
- Copiar e colar hacks avulsos do CodePen diretamente em vários componentes em vez de centralizar atrás de um único módulo reversível.

### Conexões no Cérebro

- **[confirms] philosophy-design** (pull-complexity-downwards): Confirma a regra de Ousterhout de puxar a complexidade para baixo: empacotar três anos de tratamento de peculiaridades do navegador em `view-transitions-toolkit/retargetable` protege quem escreve a aplicação da matemática de snapshots.
- **[confirms] pragmatic-programmer** (bend-or-break): Confirma o Cap. 5 de PRAG sobre design reversível: encapsular um contorno temporário de plataforma atrás de uma fronteira limpa permite adotá-lo agora e removê-lo depois com mínimo retrabalho.

---

## 2. Redirecionamento que Preserva Momento com Animações Aditivas Relativas ao Destino

- **Seção original:** How it works — Relative Additive Animations
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/bramus-interruptible-view-transitions#relative-additive-animations-momentum

> **Em linguagem simples:** Cancelar uma animação em voo para iniciar outra da posição intermediária mata a velocidade existente e cria uma quina brusca. Em vez disso, manter as animações anteriores rodando e empilhar uma nova animação WAAPI com `composite: "add"` que vai do delta entre o destino anterior e o novo até `0` preserva um momento suave e curvo.

### Teoria Completa e Raciocínio

O erro mais comum ao implementar animações interrompíveis de UI é a abordagem de cancelar e reiniciar: na interrupção, lê-se a posição intermediária do elemento, cancela-se a animação ativa e dispara-se uma nova transição das coordenadas atuais até o novo alvo. Como Bramus explica, cancelar uma animação em andamento destrói o vetor de velocidade existente, produzindo mudanças de direção secas e bruscas que parecem robóticas sempre que o usuário troca de alvo no meio do movimento.

O mecanismo central por trás do redirecionamento fluido com preservação de momento é a **composição aditiva de animações** — especificamente animações da Web Animations API (WAAPI) configuradas com `composite: "add"`, que é o equivalente em WAAPI do `animation-composition: add` no CSS. Em vez de cancelar animações em voo durante uma interrupção, cada animação anterior continua rodando até terminar naturalmente enquanto uma nova animação é empilhada de forma aditiva sobre ela.

O truque matemático decisivo que faz esse empilhamento aditivo convergir com exatidão sem deriva — técnica que Bramus atribui a **Kevin Doughty** quando se conheceram na **State of the Browser 2025**, e explicada visualmente na palestra de Bramus na **CSS Day 2026**, *"Cranking View Transitions up to 11"* — é gerar todos os keyframes sempre **relativos à nova posição de destino**. Cada nova animação percorre o delta entre o retângulo de layout discreto anterior e o novo retângulo de destino (`prevRect - nextRect`) até `0`. Como o layout subjacente já está no novo destino e todas as animações aditivas antigas estão decaindo para `0`, a soma de todos os deltas ativos parte exatamente da posição e velocidade em voo do elemento, faz uma curva orgânica conforme os vetores antigos se dissipam e aterrissa com precisão no destino final (`delta = 0`) quando a animação mais recente termina.

### Princípio e Regra

- **Superponha Deltas Relativos em Decaimento em Vez de Zerar a Velocidade:** A cada evento de redirecionamento, mantenha as animações aditivas ativas rodando e adicione uma nova animação `composite: "add"` de `(destino discreto anterior - novo destino)` até `0`. *(A superposição preserva continuidade de velocidade mesmo sob cliques rápidos arbitrários, garantindo erro zero na posição final porque todos os termos decaem até zero no novo destino de layout.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O redirecionamento suave com preservação de momento baseia-se em animações aditivas: Web Animations com `composite: "add"` (contraparte WAAPI de `animation-composition: add` no CSS).
- Cancelar uma animação em voo e iniciar uma nova a partir do ponto intermediário mata a velocidade e gera curvas secas e bruscas.
- Cada interrupção mantém as animações anteriores rodando e empilha uma nova por cima.
- O truque: os keyframes gerados são sempre relativos à nova posição de destino — animando do delta entre o retângulo de layout discreto anterior e o novo destino até `0`.
- Atribuição: técnica aprendida com Kevin Doughty na State of the Browser 2025; explicada na palestra de Bramus na CSS Day 2026, 'Cranking View Transitions up to 11'.

**O que inferimos para engenharia:**
- Matematicamente, se o estado salta `A -> B` (delta `A - B`) e é interrompido por `B -> C` (delta `B - C`), no instante exato da interrupção o deslocamento combinado relativo a `C` é `f_1(t)*(A - B) + 1.0*(B - C) = (B + f_1(t)*(A - B)) - C`, o que coincide exatamente com a posição em voo em relação a `C` mantendo intacta a velocidade `f_1'(t)*(A - B)`.
- Curvas de easing com desaceleração suave — como `cubic-bezier(0.3333, 1, 0.6667, 1)` — combinam especialmente bem com empilhamento aditivo porque cada novo delta se funde suavemente ao decaimento já em curso.

*A demonstração minimalista em WAAPI abaixo é um trecho pedagógico original ilustrando a matemática de composição relativa ao destino (delta até zero) de Kevin Doughty.*

### Exemplo Prático (Exemplo Criado para Ensino): Redirecionamento Aditivo Relativo ao Destino Minimalista em WAAPI

- **Cenário:** Um indicador interativo se move entre posições de layout sempre que o usuário clica em qualquer lugar da tela, mesmo de 3 a 5 vezes por segundo.
- **Implementação:** Guarde o retângulo discreto de destino anterior, atualize o layout para o novo destino, calcule `dx = prevRect.left - nextRect.left` e `dy = prevRect.top - nextRect.top`, e dispare uma nova animação WAAPI de `translate(dx, dy)` até `translate(0, 0)` com `composite: "add"` sem cancelar as animações anteriores.

```text
let prevDiscreteRect = el.getBoundingClientRect();

function retargetTo(mutateLayout) {
  mutateLayout(); // Element now occupies new discrete destination
  const nextDiscreteRect = el.getBoundingClientRect();

  const dx = prevDiscreteRect.left - nextDiscreteRect.left;
  const dy = prevDiscreteRect.top - nextDiscreteRect.top;
  prevDiscreteRect = nextDiscreteRect;

  // Do NOT cancel prior animations: stack destination-relative delta -> 0
  el.animate(
    [
      { transform: `translate(${dx}px, ${dy}px)` },
      { transform: "translate(0px, 0px)" },
    ],
    {
      duration: 400,
      easing: "cubic-bezier(0.3333, 1, 0.6667, 1)",
      composite: "add",
    }
  );
}
```

- **Resultado:** Mesmo sob cliques rápidos em zigue-zague, o elemento descreve curvas fluidas entre os destinos sem travar, saltar nem acumular deriva de posição ao parar.

### Como Aplicar Passo a Passo

1. Calcule o valor inicial de cada novo keyframe como a diferença entre o retângulo de destino discreto anterior e o novo retângulo de destino (não o retângulo visual em voo).
2. Defina sempre o keyframe final como identidade (`translate(0px, 0px)` ou `scale(1, 1)`) para que animações concluídas saiam limpas sem transformação residual.
3. Configure `composite: "add"` em cada animação WAAPI empilhada e evite chamar `.cancel()` nas animações aditivas de geometria ainda em execução.
4. Use uma curva ease-out suave (como `cubic-bezier(0.3333, 1, 0.6667, 1)`) e valide trajetórias curvas suaves em câmera lenta ¼×.

- **Onde usar:** Qualquer movimento de UI acionado por ponteiro, teclado ou estado (pontos móveis, indicadores ativos, listas reordenadas, cartões expansíveis, overlays de entrada/saída) sujeito a redirecionamentos frequentes em voo.
- **Quando evitar:** Propriedades discretas não aditivas (como `display` ou trocas de palavras-chave) ou simulações físicas que exijam restrições específicas de colisão de mola além da superposição linear de transformações.
- **Verificação:** Reduza a velocidade para ¼× e clique em formato de L (`A -> B`, interrompendo no meio para `C`): confirme que o caminho descreve um arco suave em vez de um canto seco de 90 graus e para exatamente no destino `C`.

### Trade-Offs

- **Empilhamento aditivo na WAAPI (`composite: "add"`) vs. loop manual de física de mola em JS (`requestAnimationFrame`)?** WAAPI aditiva roda no compositor do navegador com curvas padrão de easing e integra-se diretamente aos pseudo-elementos de View Transition, enquanto molas em `rAF` permitem modelos arbitrários de velocidade/amortecimento ao custo de trabalho na main thread e orquestração manual.
- **Deltas relativos ao destino vs. deltas relativos à posição em voo?** Deltas relativos à posição em voo exigem cancelar animações ativas (matando a velocidade) ou contam duas vezes os deslocamentos ativos; deltas relativos ao destino (`prevDiscrete - nextDiscrete -> 0`) preservam automaticamente a velocidade anterior sem contagem dupla.

### Erros Comuns e Anti-Padrões

- Chamar `anim.cancel()` a cada interrupção e reiniciar a partir de `getBoundingClientRect()` em voo, destruindo o momento e gerando quebras bruscas de direção.
- Usar `composite: "replace"` (o padrão da WAAPI) ao empilhar keyframes relativos ao destino, descartando imediatamente os vetores de movimento anteriores.

### Conexões no Cérebro

- **[extends] philosophy-design** (define-errors-out-of-existence): Estende o princípio de Ousterhout para a matemática de interação: formular keyframes como deltas relativos ao destino até zero elimina por construção descontinuidades de velocidade e bugs de estado de cancelamento.
- **[confirms] philosophy-design** (designing-for-performance): Confirma projetar ao redor do caminho rápido da plataforma: compor animações de `transform` via WAAPI `composite: "add"` mantém o movimento amigável ao compositor em vez de forçar ticks de layout por frame em JS.

---

## 3. Separação de Geometria em Pseudo-Elementos, Leitura em Voo e Clones Ocultos de Estilo

- **Seção original:** How it works — Geometry Split, getBoxQuads(), and Hidden Style Clones
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/bramus-interruptible-view-transitions#split-geometry-and-non-positional-mirroring

> **Em linguagem simples:** Uma única trilha de animação não consegue lidar de forma limpa com posição, tamanho e propriedades visuais como `background-color` em interrupções. Bramus separa a geometria em `translate()` aditivo em `::view-transition-group()` e `scale()` aditivo em `::view-transition-image-pair()`, lê a geometria viva em voo via `CSSPseudoElement#getBoxQuads()` (com fallback em elementos espelho ocultos) e espelha estilos não posicionais em um clone oculto leve aplicado logo antes do próximo snapshot.

### Teoria Completa e Raciocínio

Aplicar animações aditivas relativas dentro da árvore de pseudo-elementos de View Transitions exige tratar tanto **geometria** quanto **estilos visuais não posicionais** através de snapshots sobrepostos. A arquitetura de Bramus divide explicitamente o trabalho em dois para que uma preocupação não corrompa a outra quando um novo `startViewTransition()` interrompe uma transição ativa.

Na **trilha de geometria**, translação e escala ficam isoladas em dois pseudo-elementos distintos: **posição** é animada com `transform: translate()` em `::view-transition-group()`, enquanto **tamanho** é animado com `transform: scale()` em `::view-transition-image-pair()`. Ambas rodam como animações aditivas acumulativas. Separar `translate` no pseudo-elemento externo de grupo e `scale` no pseudo-elemento interno do par de imagens mantém os dois canais de transformação ortogonais e impede que escalas distorçam deltas de translação em interrupções empilhadas.

Para conectar interrupções com precisão entre ciclos de View Transition — em que o navegador desmonta a árvore antiga de pseudo-elementos e cria uma nova a cada chamada — o toolkit precisa ler a geometria viva em voo. Onde houver suporte, o código lê essa geometria diretamente do pseudo-elemento usando a futura API **`CSSPseudoElement#getBoxQuads()`**. Em navegadores que ainda não suportam `CSSPseudoElement#getBoxQuads()`, a implementação faz fallback transparente para **elementos espelho ocultos** que acompanham as animações de geometria ativas.

Na **trilha de estilos não posicionais**, propriedades como `background-color` ou `opacity` não podem ser expressas como deltas de transformação no `::view-transition-group()` porque o navegador congela os estilos visuais nos bitmaps dos snapshots antigo e novo. Para manter continuidade visual em interrupções, um **clone leve oculto** espelha essas animações monitoradas em segundo plano. Imediatamente antes da captura do próximo snapshot da View Transition, os valores computados atuais do clone são aplicados de volta ao elemento real no DOM — garantindo que o snapshot antigo reflita exatamente a cor ou opacidade do meio da transição e continue suavemente de onde parou.

### Princípio e Regra

- **Desacople Canais de Transformação e Aplique Estilos Espelhados Antes do Snapshot:** Atribua `translate()` e `scale()` aditivos a camadas separadas de pseudo-elementos de View Transition, leia a geometria em voo via `CSSPseudoElement#getBoxQuads()` (ou fallback em espelho oculto) e aplique os valores computados espelhados de propriedades não posicionais no elemento real imediatamente antes da captura do snapshot. *(Isolar translação de escala evita artefatos de acoplamento matricial na composição aditiva, enquanto a aplicação pré-snapshot atravessa a fronteira de bitmap que View Transitions nativas não conseguem interpolar após pular.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Para lidar com geometria e estilos visuais em interrupções, a lógica de animação divide o trabalho em dois.
- Posição é animada com `transform: translate()` em `::view-transition-group()`, enquanto tamanho usa `transform: scale()` em `::view-transition-image-pair()`, ambos rodando como animações aditivas acumulativas.
- A geometria viva em voo é lida via `CSSPseudoElement#getBoxQuads()` onde disponível, com fallback para elementos espelho ocultos em navegadores que ainda não suportam.
- Propriedades não posicionais como `background-color` ou `opacity` são tratadas separadamente: um clone leve oculto espelha essas animações em segundo plano e, logo antes da captura do próximo snapshot, seus valores computados atuais são aplicados de volta no elemento real para a transição continuar suavemente.

**O que inferimos para engenharia:**
- Como o espelhamento de estilos não posicionais aplica valores computados inline no elemento real logo antes do snapshot, essas sobrescritas inline temporárias precisam ser limpas quando a atualização do DOM ocorre para que as regras CSS do novo estado-alvo valham para o novo snapshot.
- Listar em `propsToMonitor` apenas propriedades visuais realmente animadas mantém o clone oculto leve e evita leituras desnecessárias de `getComputedStyle()` ou recálculos de estilo redundantes em cliques rápidos.

*A sequência de leitura e aplicação pré-snapshot abaixo é um blueprint original ilustrando como a leitura via `getBoxQuads()`/espelho e a aplicação do clone oculto se coordenam ao redor de `document.startViewTransition()`.*

### Exemplo Prático (Exemplo Criado para Ensino): Sequência em Duas Trilhas de Leitura Pré-Snapshot e Aplicação de Estilos

- **Cenário:** Um cartão muda de posição, largura/altura e `background-color` (de azul para verde), e o usuário clica novamente no meio da transição para enviá-lo a vermelho em um terceiro tamanho e posição.
- **Implementação:** Antes de iniciar a View Transition interruptora, leia a geometria viva em voo (`getBoxQuads()` no pseudo-elemento ou espelho oculto de fallback), leia o `background-color` computado atual do clone oculto (verde-azulado intermediário), aplique esse estilo inline no cartão real para o snapshot antigo, limpe-o dentro de `update()` ao aplicar o novo estado e anexe `translate()` aditivo em `::view-transition-group()` e `scale()` aditivo em `::view-transition-image-pair()`.

```text
// Conceptual lifecycle when an interruption fires mid-transition:
// 1. SENSE LIVE GEOMETRY (progressive enhancement)
const liveGeometry = hasPseudoBoxQuads()
  ? readPseudoElementBoxQuads(viewTransitionGroupPseudo)
  : hiddenGeometryMirror.getBoundingClientRect();

// 2. COMMIT NON-POSITIONAL MIRRORED STYLES RIGHT BEFORE OLD SNAPSHOT
const cloneComputed = getComputedStyle(hiddenStyleClone);
for (const prop of propsToMonitor) {
  realElement.style.setProperty(prop, cloneComputed.getPropertyValue(prop));
}

// 3. CAPTURE OLD SNAPSHOT (now captures mid-flight color/opacity) -> MUTATE DOM
const vt = document.startViewTransition(() => {
  for (const prop of propsToMonitor) realElement.style.removeProperty(prop);
  mutateTheDOM(); // Real element moves to new discrete layout & target CSS color
});

// 4. ONCE PSEUDO-ELEMENTS ARE READY, ATTACH SPLIT ADDITIVE ANIMATIONS
//    - ::view-transition-group(name)      -> additive transform: translate()
//    - ::view-transition-image-pair(name) -> additive transform: scale()
//    - hiddenStyleClone                   -> mirror new background-color/opacity WAAPI
```

- **Resultado:** Posição, dimensões e `background-color` pivotam suavemente a partir do quadro visual exato em voo para o terceiro estado, sem nenhum flash do verde final que foi interrompido.

### Como Aplicar Passo a Passo

1. Mantenha animações de posição e tamanho desacopladas em `::view-transition-group()` (`translate()`) e `::view-transition-image-pair()` (`scale()`) em vez de misturar ambas em um único pseudo-elemento.
2. Faça detecção de recurso em runtime para `CSSPseudoElement#getBoxQuads()` e mantenha o fallback com elementos espelho ocultos para navegadores sem suporte.
3. Declare explicitamente toda propriedade animada não posicional (`background-color`, `opacity`, etc.) em `propsToMonitor` para que o clone oculto a espelhe e aplique antes do próximo snapshot.
4. Verifique se os espelhos e clones ocultos ficam fora da árvore de acessibilidade, sem eventos de ponteiro e fora do fluxo de layout para nunca interferir em interações ou leitores de tela.

- **Onde usar:** Elementos que simultaneamente se movem, mudam de tamanho e transicionam propriedades visuais (`background-color`, `opacity`) em View Transitions interrompíveis em motores de navegador heterogêneos.
- **Quando evitar:** Monitorar dezenas de propriedades CSS não animadas sem necessidade em `propsToMonitor`, ou animar elementos com subárvores pesadas onde clones ocultos duplicariam estrutura DOM custosa.
- **Verificação:** Interrompa uma transição na metade de um movimento simultâneo com redimensionamento e troca de cor em velocidade ¼× tanto em um navegador com `getBoxQuads()` quanto em um navegador em fallback, confirmando zero salto em posição, escala ou cor.

### Trade-Offs

- **Usar `CSSPseudoElement#getBoxQuads()` vs. rodar sempre elementos espelho ocultos?** `CSSPseudoElement#getBoxQuads()` lê a geometria viva do pseudo-elemento diretamente sem nós espelho duplicados de geometria, enquanto manter o fallback de espelhos ocultos garante compatibilidade em navegadores onde o método ainda não chegou.
- **Lista explícita `propsToMonitor` vs. clonar e aplicar automaticamente todas as propriedades CSS?** Uma lista explícita (`propsToMonitor: ["background-color"]`) mantém a animação do clone e as leituras de estilo computado mínimas e previsíveis, ao custo de exigir que o desenvolvedor declare cada propriedade visual a redirecionar.

### Erros Comuns e Anti-Padrões

- Esquecer de incluir estilos visuais animados como `background-color` ou `opacity` em `propsToMonitor`, causando movimento geométrico suave combinado com um salto brusco de cor ou transparência.
- Combinar `translate()` e `scale()` aditivos na mesma camada de pseudo-elemento sem desacoplamento, fazendo fatores de escala distorcerem coordenadas de translação empilhadas.

### Conexões no Cérebro

- **[extends] legacy-code** (sensing-and-separation): Estende o padrão de sensing e separação de Feathers para renderização no navegador: elementos espelho ocultos e clones leves de estilo atuam como proxies de leitura não invasivos quando a plataforma oculta o estado em voo.
- **[confirms] fundamentos-arq** (modularity): Confirma o Cap. 3 de FSA2 sobre modularidade estrutural: separar geometria (pseudo-elementos de `translate` vs. `scale`) de estilos visuais não posicionais impede interferência entre preocupações durante interrupções.

---

## 4. Aplicando `startRetargetableViewTransition` e Validando Quatro Cenários de Interrupção

- **Seção original:** Demo & How to use
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/bramus-interruptible-view-transitions#toolkit-api-demo-scenarios-and-adoption

> **Em linguagem simples:** Usar o pacote reduz toda a matemática aditiva, separação de pseudo-elementos e gestão de clones a uma única chamada `startRetargetableViewTransition({ elements, animation, update })` — e a demo de quatro exemplos de Bramus no CodePen com alternador de ¼× mostra exatamente quais cenários de borda (ponto móvel, embaralhamento multi-elemento, entrada e saída) precisam ser verificados.

### Teoria Completa e Raciocínio

A API pública exposta em `view-transitions-toolkit/retargetable` destila todo o motor de redirecionamento em um único ponto de entrada declarativo: `startRetargetableViewTransition`. Quem chama passa três campos de configuração de topo: `elements` (um array de descritores, cada um com uma referência `element` como `$box` e sua lista `propsToMonitor` como `["background-color"]`), `animation` (parâmetros de tempo como `duration: 400` e `easing: "cubic-bezier(0.3333, 1, 0.6667, 1)"`) e `update` (o callback de mutação do DOM, por exemplo `mutateTheDOM`).

Bramus destaca explicitamente uma capacidade importante além do snippet mínimo: o pacote também suporta **definições de animações de entrada (entry) e saída (exit)**, embora essas opções extras tenham sido omitidas do bloco introdutório. Essa distinção importa em interfaces de produção porque atualizações reais de estado raramente apenas movem elementos persistentes — itens também entram e saem no meio da transição quando usuários abrem, fecham ou filtram componentes rapidamente.

Para tornar a diferença de comportamento inequívoca, Bramus publicou uma demo multipágina no CodePen (*Retargetable View Transitions* por `@bramus`), além do site de demonstração do View Transitions Toolkit e do pacote no npm (`view-transitions-toolkit`). A demo exercita quatro categorias concretas de interação: (1) um **ponto clicável livremente** (redirecionamento posicional rápido de elemento único), (2) um **embaralhamento multi-elemento** (movimento sobreposto simultâneo de vários elementos), (3) **animações de entrada redirecionáveis** e (4) **animações de saída redirecionáveis**. Dois controles diagnósticos — a chave liga/desliga **Retargetable View Transition** e o alternador **Slow down time (¼×)** — funcionam como um harness prático de QA: desligar o redirecionamento em velocidade ¼× escancara imediatamente o salto brusco nativo.

### Princípio e Regra

- **Teste Interrompibilidade de Movimento nos Quatro Formatos de Ciclo de Vida em Câmera Lenta:** Valide transições de UI redirecionáveis em velocidade ¼× com chave A/B cobrindo movimento de elemento único, embaralhamento multi-elemento, animações de entrada e animações de saída — nunca apenas em cliques isolados no caminho feliz. *(Em velocidade normal (400 ms), saltos de um quadro e flashes de cor se escondem no borrão de movimento, enquanto câmera lenta em ¼× alternando o redirecionamento liga/desliga expõe cada descontinuidade em voo na hora.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Demo multipágina no CodePen ('Retargetable View Transitions' por @bramus) inclui quatro exemplos: ponto clicável livremente, embaralhamento multi-elemento, animações de entrada redirecionáveis e animações de saída redirecionáveis.
- A demo inclui os alternadores 'Retargetable View Transition' e 'Slow down time (¼×)'; desligar o redirecionamento torna a diferença imediatamente óbvia.
- API exata de uso: `import { startRetargetableViewTransition } from "view-transitions-toolkit/retargetable";` chamando `startRetargetableViewTransition({ elements: [{ element: $box, propsToMonitor: ["background-color"] }], animation: { duration: 400, easing: "cubic-bezier(0.3333, 1, 0.6667, 1)" }, update: mutateTheDOM })`.
- Nota explícita: definições para animações de entrada e saída não aparecem no trecho, mas também são suportadas pelo pacote.
- Links publicados: Demo Retargetable View Transitions no CodePen, View Transitions Toolkit Demo Site e `view-transitions-toolkit` no npm.

**O que inferimos para engenharia:**
- Passar um array de descritores `{ element, propsToMonitor }` torna transições de embaralhamento multi-elemento diretas: cada participante de uma grade ou lista reordenada entra no mesmo array `elements` antes de `update` mutar o DOM.
- Adicionar um multiplicador de câmera lenta em modo de desenvolvimento (ex.: duração `4×` sob flag de debug) direto no Storybook ou barra de QA replica o alternador ¼× de Bramus para verificação contínua de regressões.

*O exemplo de embaralhamento de múltiplos cartões abaixo adapta o snippet `startRetargetableViewTransition` de Bramus para mostrar registro multi-elemento e um multiplicador de câmera lenta para QA.*

### Exemplo Prático (Exemplo Criado para Ensino): Embaralhamento Multi-Elemento com `startRetargetableViewTransition` e Alternador de QA ¼×

- **Cenário:** Uma grade filtrável de dashboard reordena cartões e atualiza seu `background-color` e `opacity` de destaque sempre que o usuário clica rapidamente nos botões de ordenação.
- **Implementação:** Registre cada cartão com suas propriedades visuais animadas em `elements`, mantenha a mutação do DOM síncrona dentro de `update` e suporte uma flag opcional de debug `slowMo` multiplicando a duração por 4 (velocidade ¼×) durante o QA.

```text
import { startRetargetableViewTransition } from "view-transitions-toolkit/retargetable";

function shuffleGrid($cards, mutateTheDOM, { slowMo = false } = {}) {
  startRetargetableViewTransition({
    elements: Array.from($cards, ($card) => ({
      element: $card,
      propsToMonitor: ["background-color", "opacity"],
    })),
    animation: {
      duration: slowMo ? 1600 : 400, // 1/4x time in QA slow-mo mode
      easing: "cubic-bezier(0.3333, 1, 0.6667, 1)",
    },
    update: mutateTheDOM,
  });
}
```

- **Resultado:** Reordenações rápidas redirecionam suavemente cada cartão em movimento e suas transições de cor/opacidade ao mesmo tempo, e o QA pode inspecionar curvas em voo na velocidade ¼× com um clique.

### Como Aplicar Passo a Passo

1. Instale `view-transitions-toolkit` via npm e importe `startRetargetableViewTransition` de `view-transitions-toolkit/retargetable`.
2. Passe cada elemento DOM participante em `elements`, listando em `propsToMonitor` apenas as propriedades CSS não posicionais realmente animadas (ex.: `["background-color"]`, `["opacity"]`).
3. Configure `animation` (`duration`, `easing`) e passe a alteração de estado do DOM dentro de `update`, adicionando definições de entrada/saída do pacote quando elementos entrarem ou saírem no meio do movimento.
4. Adicione um alternador de desenvolvimento de ¼× + liga/desliga de redirecionamento e teste os quatro padrões: alvo único, embaralhamento multi-elemento, interrupção de entrada e interrupção de saída.

- **Onde usar:** Listas interativas, embaralhamento de cartões/kanban, indicadores ativos de abas/pills, transições de filtro e overlays ou painéis alternados rapidamente.
- **Quando evitar:** Tabelas virtualizadas grandes com centenas de nós DOM movendo simultaneamente a cada quadro, onde animar dezenas de grupos de pseudo-elementos de View Transition saturaria a composição na GPU.
- **Verificação:** Em câmera lenta ¼×, alterne entre redirecionamento LIGADO e DESLIGADO enquanto dispara rapidamente um movimento, um embaralhamento multi-elemento, uma entrada e uma saída; confirme zero saltos para o estado final quando LIGADO.

### Trade-Offs

- **Duração curta (ex.: 200 ms) vs. duração expressiva (ex.: 400 ms) com redirecionamento?** Sem redirecionamento, times acabam encurtando durações para disfarçar saltos na interrupção; com redirecionamento aditivo, um ease-out de 400 ms parece expressivo e instantaneamente responsivo porque o usuário nunca espera terminar.
- **Registrar todos os elementos filhos em `elements` vs. transicionar apenas contêineres de cartão de nível superior?** Transicionar contêineres de nível superior minimiza a quantidade de pseudo-elementos e clones ocultos, enquanto registrar elementos internos aumenta a fidelidade visual ao custo de mais snapshots e clones.

### Erros Comuns e Anti-Padrões

- Testar transições apenas em velocidade 1× com cliques lentos e pacientes — deixando passar saltos sutis em voo, falhas de escala ou trocas bruscas de cor que o QA em ¼× com cliques rápidos expõe na hora.
- Assumir que a configuração mínima de elementos persistentes trata automaticamente elementos que entram e saem sem configurar as definições de animação de entrada e saída do pacote.

### Conexões no Cérebro

- **[confirms] philosophy-design** (modules-should-be-deep): Confirma o ideal de módulo profundo de Ousterhout: uma interface de 12 linhas em `startRetargetableViewTransition` oculta empilhamento aditivo WAAPI, transformações separadas em pseudo-elementos, fallback de `getBoxQuads()` e aplicação de clones de estilo.
- **[confirms] pragmatic-programmer** (a-pragmatic-approach): Confirma o Cap. 2 de PRAG sobre tracer bullets e feedback demonstrável: construir um CodePen interativo com quatro cenários, câmera lenta ¼× e chave liga/desliga torna a correção imediatamente verificável.

---

## Diagramas e Modelos Visuais

### Figure 1 (Motion Behavior Synthesis from Demo Recording & CSS Day 2026 Talk Clip) — Trajetórias de Interrupção: Salto Nativo vs. Cancelar e Reiniciar vs. Composição Aditiva Relativa

- **O que mostra:** Comparação lado a lado de um elemento movendo-se de `A -> B` e interrompido no meio do caminho para `C` sob três estratégias: `document.startViewTransition()` padrão pulando para `B`, cancelar-e-reiniciar virando em quina seca no meio do trajeto e WAAPI `composite: "add"` curvando suavemente com `(A-B)->0` mais `(B-C)->0`.
- **Como ler:** Leia cada painel do início `A` passando pelo ponto de interrupção `*` até o destino final `C`. Observe como apenas o Painel 3 preserva o vetor de velocidade de `A -> B` enquanto faz uma curva suave até pousar exatamente em `C` (`delta = 0`).
- **Insight central:** Manter as animações anteriores rodando e empilhar deltas relativos ao destino até `0` preserva o momento sem nunca pular para `B` nem matar a velocidade em voo.

```text
1) DEFAULT startViewTransition()   2) CANCEL & RESTART           3) RELATIVE ADDITIVE (composite:"add")
   (Skips active transition)          (Kills mid-flight velocity)   (Stacks prev + new delta -> 0)

A -----> * ===SNAP===> B           A -----> *                    A -----> *
                       |                    | (sharp 90 deg)               \  (smooth momentum curve:
                       |                    |  abrupt turn                  \  anim1 (A-B->0) decaying
                       v                    v                                \ + anim2 (B-C->0) stacked)
                       C                    C                                 `---> C (sum = 0)
```

### Figure 2 (Architecture Schematic — Original Synthesis) — Motor em Duas Trilhas de View Transitions Redirecionáveis (`view-transitions-toolkit/retargetable`)

- **O que mostra:** Como `startRetargetableViewTransition()` orquestra geometria (`translate()` aditivo em `::view-transition-group()` + `scale()` aditivo em `::view-transition-image-pair()`, lida via `CSSPseudoElement#getBoxQuads()` ou fallback em espelho oculto) separadamente de propriedades visuais não posicionais (clone leve oculto aplicando valores computados no elemento real logo antes do snapshot).
- **Como ler:** Siga de cima para baixo em uma chamada interruptora: a leitura viva captura a geometria em voo e aplica os estilos não posicionais espelhados no elemento real, depois `startViewTransition(update)` captura um snapshot antigo contínuo e muta o DOM, e por fim as duas trilhas aditivas de transformação e o clone de estilo iniciam rumo ao novo destino.
- **Insight central:** Desacoplar transformações geométricas de estilos visuais congelados em bitmap permite que a WAAPI aditiva cuide do movimento fluido enquanto clones ocultos garantem snapshots contínuos de cor e opacidade em voo.

```text
startRetargetableViewTransition({ elements, animation, update })
                       |
       +---------------+-------------------------------+
       |                                               |
       v  [TRACK 1: GEOMETRY]                          v  [TRACK 2: NON-POSITIONAL STYLES]
+-----------------------------------------+    +---------------------------------------------+
| Live Mid-Flight Geometry Sensing        |    | Lightweight Hidden Clone (propsToMonitor)   |
|  - Primary : CSSPseudoElement#getBoxQuads()  |  - Mirrors background-color, opacity, etc.  |
|  - Fallback: Hidden Mirror Elements     |    |  - Right before snapshot: commit computed   |
+--------------------+--------------------+    |    values back onto the real DOM element    |
                     |                         +----------------------+----------------------+
                     +----------------------+-------------------------+
                                            v
                  document.startViewTransition(() => update())
                  (Old snapshot captures seamless mid-flight styles)
                                            |
       +------------------------------------+--------------------------------+
       v                                    v                                v
::view-transition-group()       ::view-transition-image-pair()     Hidden Style Clone
  transform: translate()          transform: scale()                 Mirrors next style
  composite: "add" (delta->0)     composite: "add" (delta->1)        animation in bg
```

## Padrão Nativo vs. Cancelar e Reiniciar vs. Redirecionamento Aditivo Relativo

| Dimensão | `document.startViewTransition()` Padrão | Cancelar e Reiniciar do Meio | Aditivo Relativo (`view-transitions-toolkit/retargetable`) |
| --- | --- | --- | --- |
| Comportamento na interrupção em voo | Pula imediatamente a transição ativa para o estado final antes do próximo snapshot | Cancela a animação ativa e recomeça do meio, matando a velocidade (curva seca e brusca) | Mantém animações anteriores rodando e empilha animação `composite: "add"` com delta->0 relativo ao destino |
| Separação de posição e tamanho | Animação nativa única por transição discreta | Recálculo manual de transformação combinada em voo | `transform: translate()` em `::view-transition-group()` + `transform: scale()` em `::view-transition-image-pair()` |
| Estilos não posicionais (`background-color`, `opacity`) | Salta direto para o valor final anterior antes de capturar o próximo snapshot antigo | Sujeito a salto brusco de cor/opacidade na troca do snapshot | Clone leve oculto espelha estilos em segundo plano e aplica valores computados no elemento real pré-snapshot |
| Leitura de geometria em voo e portabilidade | Nenhuma (pula para o layout final) | Leituras repetidas de retângulo DOM na main thread ao cancelar | `CSSPseudoElement#getBoxQuads()` onde disponível, com fallback para elementos espelho ocultos |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[CONFIRMS] philosophy-design#modules-should-be-deep** (2026-12-20): Confirma o princípio de módulos profundos de Ousterhout na engenharia frontend moderna (dez/2026): `startRetargetableViewTransition()` expõe uma interface declarativa enxuta (`elements`, `animation`, `update`) enquanto oculta composição aditiva WAAPI, transformações separadas em pseudo-elementos, fallback de `CSSPseudoElement#getBoxQuads()` e aplicação de clones de estilo.
- **[CONFIRMS] philosophy-design#pull-complexity-downwards** (2026-12-20): Confirma o princípio de puxar a complexidade de plataforma para baixo: após quase três anos refinando protótipos, mover a mecânica de redirecionamento para `view-transitions-toolkit/retargetable` poupa cada aplicação de reimplementar deltas relativos ao destino e fallbacks específicos de navegador.
- **[UPDATES] legacy-code#sensing-and-separation** (2026-12-20): Estende o conceito de sensing e separação de Feathers para pipelines de renderização de navegador em 2026: quando navegadores ainda não oferecem leitura direta em voo (`CSSPseudoElement#getBoxQuads()`) ou continuidade não posicional no snapshot, elementos espelho ocultos e clones de estilo atuam como proxies de leitura desacoplados aplicados apenas na fronteira do snapshot.
- **[CONFIRMS] pragmatic-programmer#bend-or-break** (2026-12-20): Confirma o conselho de arquitetura reversível de PRAG: isolar um contorno de plataforma em userland atrás de um wrapper limpo de transição permite entregar View Transitions interrompíveis hoje e migrar sem atrito quando os navegadores implementarem redirecionamento nativamente.
