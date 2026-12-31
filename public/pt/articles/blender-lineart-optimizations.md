# ART-28 · Otimizações do LineArt no Blender

> Como correções simples guiadas por profiling reduziram o tempo do LineArt no Blender 5.4 em 2,7× nas cenas padrão (175 → 65 ms) e 75,8× em uma cena com muitos objetos e sombras (39,6 s → 0,52 s) — usando menos memória e menos código.

- **Autor / Organização:** Aras Pranckevičius · Aras Pranckevičius
- **Publicado em:** 2026-12-16
- **Trilha:** Engenharia de Performance
- **Fonte Original:** https://www.aras-p.info/blog/2026/12/16/Blender-LineArt-optimizations/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/blender-lineart-optimizations
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 10/14 extracted (4 skipped)

## Entendendo o Artigo

- **Problema resolvido:** O modificador LineArt baseado em CPU do Blender (que gera traços 2D de Grease Pencil a partir da geometria 3D da cena, profundidade de oclusão e contornos opcionais de sombra na perspectiva da luz) consumia a maior parte do tempo de exportação em um arquivo de teste e colapsava para ~40 segundos por quadro em cenas combinando muitos objetos com linhas de contorno de sombra — devido a buscas quadráticas O(n²) ocultas por objeto e contenção de mutex/alocação projetada para CPUs de 4 threads em vez de hardware moderno com 16+ threads.
- **Público-alvo:** Engenheiros de performance, desenvolvedores de gráficos, DCCs e motores de jogos que operam pipelines de geometria em CPU, engenheiros de sistemas depurando gargalos de escala multicore e mantenedores de bases C/C++ maduras.
- **Argumento central:** Grandes saltos de performance em pipelines maduros de CPU raramente exigem algoritmos exóticos — eles vêm de fazer profiling em cenas representativas e combinações de estresse antes de formular hipóteses. Corrigir escala O(n²) não testada (Primeira Lei de Dawson) e eliminar gargalos legados de mutex e listas livres compartilhadas que quebram em CPUs de 16+ threads rendeu muito mais do que reescrever a estrutura espacial que especialistas da base presumiam ser a vilã — entregando ganhos de 2,7× a 75,8× com menos memória e menos código.
- **Progressão:** O artigo avança de uma descoberta acidental durante o profiling de um novo exportador FBX, para a visão arquitetural das ferramentas NPR do Blender e do pipeline CPU de 7 estágios do LineArt, para duas cascatas incrementais de 12 otimizações medidas no Apple M4 Max (média geométrica de 4 cenas e cena de estresse com muitos objetos e sombras) ilustrando a Primeira Lei de Dawson, para três lições duradouras de engenharia de performance (medir em vez de adivinhar, escalabilidade por contagem de núcleos e critério de parada com ganho triplo), encerrando com uma reflexão honesta do fim de 2026 sobre manter projetos maduros na era dos enxames de agentes LLM ('lollum').

### Como Explicar para Humanos

Imagine tentar acelerar um estúdio de desenho técnico onde todos juram que o gargalo é o arquivo de plantas (a quad-tree). Em vez de reconstruir o arquivo primeiro, você mede o estúdio com um cronômetro — e descobre dois problemas muito mais simples: quando o projeto tem muitas salas e sombras, cada desenhista confere todas as salas contra todas as outras (O(n²)), e 16 desenhistas fazem fila por uma única caixa compartilhada de borrachas (contenção de mutex). Trocar a varredura por um mapa indexado e dar uma bandeja própria para cada desenhista deixa projetos comuns 2,7× mais rápidos e o pior caso 76× mais rápido — antes mesmo de encostar no arquivo de plantas.

### Como Operacionalizar em LLMs

Operacionalize este artigo ao otimizar pipelines CPU multithread maduros: (1) combine sempre benchmarks de média geométrica em cargas típicas com testes de estresse combinatórios (alta contagem de entidades × flags opcionais como sombras) para expor loops O(n²) ocultos conforme a Primeira Lei de Dawson; (2) nunca confie na intuição de especialistas da base sobre qual estágio é mais lento — faça profiling ponta a ponta e ordene otimizações pelo impacto medido; (3) elimine primeiro buscas quadráticas (`Map lookups`), depois remova contenção entre núcleos (`Per-thread free lists`, `Batch allocation`, `Per-thread markers`) escrita para CPUs de ~4 threads que trava em 16+ threads, mexendo em estruturas espaciais (`Tile limit`, `Change tree build`) apenas depois dos ganhos maiores e mais simples; (4) trate mais rápido + menos memória + menos código como critério pragmático ideal de parada.

## Princípios Centrais

- **Faça Profiling Antes de Otimizar — Nunca Confie na Intuição de Gargalos:** Mesmo engenheiros que conhecem profundamente uma base costumam errar o gargalo principal; meça cargas reais antes de reescrever estruturas complexas como árvores espaciais.
- **Cace Combinações O(n²) Não Testadas (Primeira Lei de Dawson):** Algoritmos quadráticos passam despercebidos em cenas pequenas de teste até chegarem à produção e colapsarem em escala; teste explicitamente alta contagem de entidades combinada com flags opcionais.
- **Reaudite Sincronização Legada para Contagens Modernas de Núcleos:** Mutexes e alocadores compartilhados que escalavam bem em CPUs de 4 threads há dez anos viram gargalos primários em CPUs de 16+ threads e devem dar lugar a estruturas locais por thread e alocação em lote.
- **Pare no Ganho Triplo: Mais Rápido, Menos Memória e Menos Código:** Trabalho de otimização não precisa de complexidade exótica para ficar completo; entregar um PR que acelera a execução enquanto reduz simultaneamente o uso de memória e o tamanho do código é um ponto pragmático ideal de parada.

---

## 1. Por Que o LineArt do Blender Roda na CPU e Como Funciona Seu Pipeline de Geometria em 7 Estágios

- **Seção original:** Introduction & Line Art in Blender
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/blender-lineart-optimizations#lineart-cpu-pipeline-architecture

> **Em linguagem simples:** Enquanto fazia profiling de um novo exportador FBX, Aras descobriu que o cálculo do LineArt consumia a maior parte do tempo de exportação. Diferente de shaders GPU em espaço de imagem, o LineArt roda na CPU porque gera geometria editável real — incluindo linhas oclusas — por meio de um pipeline de 7 estágios com projeção, tiling em quad-tree, interseção, oclusão e encadeamento.

### Teoria Completa e Raciocínio

O esforço de otimização começou por acaso — alinhado ao hábito assumido de Aras Pranckevičius de mergulhar em tangentes técnicas (suas contribuições ao Blender desde 2022 começaram em parte por um tweet de Arseny e em parte enquanto construía uma casa). Ao desenvolver um novo exportador FBX e fazer profiling do tempo de exportação em um arquivo de teste, ele notou que o 'Line Art calculation' respondia pela maior parte do tempo total de exportação.

O Blender oferece três grandes sistemas de desenho não fotorrealista (NPR) baseado em linhas, cada um nascido em uma era arquitetural distinta: (1) Grease Pencil, adicionado em 2008 (Blender 2.48) para rabiscar anotações simples sobre a viewport, que evoluiu para uma ferramenta completa de desenho em produção (como na palestra *Inklines Across the Spider-Verse* de 2023); (2) FreeStyle, adicionado em 2013 (Blender 2.67) como uma espécie de motor de renderização separado que calcula traços 2D da geometria com amplo controle procedural de render e composição; e (3) LineArt, adicionado em 2021 (Blender 2.93) como um modificador do Grease Pencil — não um render engine separado — produzindo geometria de entrada para o Grease Pencil e, desde 2024 (Blender 4.3), combinável com Geometry Nodes para controle procedural e ferramentas customizadas.

Tanto o FreeStyle quanto o LineArt rodam na CPU por motivos arquiteturais fundamentais: eles não são efeitos de pós-processamento em espaço de imagem na hora do render. Eles geram geometria real, incluindo inclusive geometria oclusa, para que etapas posteriores possam unir, suavizar ou modificar esses traços — operações que hoje vivem todas na CPU. O Blender 3.3 (2022) já havia entregue uma primeira rodada de otimizações no LineArt ao paralelizar partes dos cálculos em múltiplas threads e simplificar alguns trechos.

O cálculo CPU do LineArt percorre sete estágios principais: (1) Carregar geometria — percorrer os objetos coletando vértices, triângulos, arestas e dados relevantes; (2) Projetar — projetar para o espaço de clip da câmera ativa e descartar o irrelevante (culling); (3) Construir estrutura de aceleração — dividir a tela em tiles, distribuir triângulos nos tiles e subdividir recursivamente tiles com muitos triângulos formando uma quad-tree; (4) Intersectar triângulos — durante a montagem dos tiles, intersectar triângulos entre si e registrar linhas de interseção; (5) Oclusão de linhas — usar os tiles para descobrir quais linhas estão oclusas por triângulos, quebrar linhas parcialmente oclusas e registrar quantas superfícies ocluem cada segmento ('profundidade de oclusão') para aplicar estilos distintos depois; (6) Encadear linhas — unir segmentos que compartilham extremidades em cadeias/tiras maiores; e (7) Converter as cadeias em traços de Grease Pencil. Quando sombras estão ativadas, um processo muito parecido roda também na perspectiva da luz.

### Princípio e Regra

- **Entenda o Contrato de Saída do Pipeline Antes de Propor Reescritas Arquiteturais:** Antes de perguntar 'por que isso não está na GPU?', mapeie o que os consumidores a jusante exigem (topologia exata, segmentos oclusos, contagem de profundidade de oclusão, cadeias de extremidades) e faça profiling dos estágios reais no modelo atual. *(Pular direto para uma reescrita em GPU quebra contratos de geometria na CPU a jusante (como encadeamento no Grease Pencil/Geometry Nodes e profundidade de oclusão), enquanto entender o pipeline de 7 estágios revela ganhos de ordens de grandeza na CPU sem alterar o comportamento.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Aras começou a contribuir com o Blender em 2022 em parte por um tweet de Arseny e em parte enquanto construía uma casa; esbarrou no LineArt ao fazer profiling de tempos de exportação em um arquivo de teste do novo exportador FBX.
- As 3 ferramentas NPR de linha do Blender: Grease Pencil (2008, Blender 2.48; palestra 'Inklines Across the Spider-Verse' de 2023), FreeStyle (2013, Blender 2.67, motor de render separado) e modificador LineArt (2021, Blender 2.93; combinável com Geometry Nodes desde 2024, Blender 4.3).
- FreeStyle e LineArt rodam na CPU porque não são recursos de espaço de imagem em tempo de render; geram geometria real incluindo geometria potencialmente oclusa que pode ser unida, suavizada ou alterada na CPU.
- 7 estágios: (1) Carregar geometria, (2) Projetar no clip space da câmera e fazer culling, (3) Estrutura de aceleração em tiles/quad-tree na tela, (4) Interseção triângulo-triângulo durante a montagem dos tiles, (5) Oclusão de linhas com quebra parcial + contagem de profundidade de oclusão, (6) Encadear linhas com extremidades compartilhadas, (7) Converter em traços Grease Pencil. Sombras rodam um passo similar na perspectiva da luz. O Blender 3.3 (2022) já havia paralelizado partes do LineArt.

**O que inferimos para engenharia:**
- Como pipelines de exportação (como o exportador FBX) avaliam o grafo de dependências da cena incluindo modificadores ativos, um modificador lento degrada silenciosamente fluxos aparentemente não relacionados — tornando o profiling ponta a ponta em ferramentas vizinhas um ótimo detector de gargalos.
- Adicionar um passo de sombras na perspectiva da luz praticamente dobra o trabalho do pipeline de geometria e multiplica interações entre objetos, criando uma superfície fértil para regressões de performance não testadas.

*O blueprint de instrumentação do pipeline CPU de 7 estágios abaixo é uma criação original ilustrando como medir cada estágio no estilo do LineArt (mais o passo opcional de sombras) para expor qual fase realmente domina antes de mudar a arquitetura.*

### Exemplo Prático (Exemplo Criado para Ensino): Harness de Medição por Estágio para um Pipeline de Geometria CPU Multiestágio

- **Cenário:** Uma etapa de exportação ou avaliação em um software CAD/DCC fica inesperadamente lenta, e o time debate entre portar a geração de traços para compute shaders na GPU ou reescrever a quad-tree.
- **Implementação:** Envolva cada um dos 7 estágios lógicos (mais o passo opcional de sombra na perspectiva da luz) em temporizadores de escopo sem overhead junto de contadores de objetos/triângulos para atribuir o tempo real tanto em cenas típicas quanto de estresse.

```text
struct PipelineTimings {
  double load_geom_ms = 0, project_cull_ms = 0, quadtree_build_ms = 0;
  double tri_intersect_ms = 0, line_occlusion_ms = 0, chain_lines_ms = 0;
  double emit_strokes_ms = 0, shadow_pass_ms = 0;
  size_t objects = 0, triangles = 0, edges = 0;
};

void evaluate_line_pipeline(Scene& scene, bool shadows, PipelineTimings& t) {
  SCOPED_MS(t.load_geom_ms)      load_objects_and_meshes(scene, t);
  SCOPED_MS(t.project_cull_ms)   project_clip_space_and_cull(scene);
  SCOPED_MS(t.quadtree_build_ms) build_screen_tile_quadtree(scene);
  SCOPED_MS(t.tri_intersect_ms)  intersect_tile_triangles(scene);
  SCOPED_MS(t.line_occlusion_ms) split_occluded_and_count_depth(scene);
  if (shadows) {
    SCOPED_MS(t.shadow_pass_ms)  run_light_space_shadow_pipeline(scene);
  }
  SCOPED_MS(t.chain_lines_ms)    chain_shared_endpoints(scene);
  SCOPED_MS(t.emit_strokes_ms)   convert_chains_to_strokes(scene);
}
```

- **Resultado:** Expõe os percentuais exatos de tempo por estágio e os expoentes de escala com o número de objetos antes que alguém invista semanas em um port desnecessário para GPU ou reescrita do estágio errado.

### Como Aplicar Passo a Passo

1. Audite os consumidores a jusante do pipeline (geometria editável, topologia oclusa, profundidade de oclusão, nós procedurais) para confirmar quais restrições de execução são inegociáveis.
2. Mapeie o pipeline em estágios lógicos claros (ingestão, projeção/culling, índice espacial, interseções, visibilidade/oclusão, encadeamento, saída) mais modos opcionais como passos de sombra.
3. Faça profiling do fluxo completo do chamador (ex.: exportação ou avaliação de quadro) em vez de apenas microbenchmarks isolados para flagrar modificadores dominando o tempo.
4. Registre tempo por estágio e contagens de entidades (objetos, triângulos, threads) para estabelecer uma linha de base reprodutível antes de editar qualquer algoritmo.

- **Onde usar:** Pipelines limitados por CPU de geometria, CAD, gráficos vetoriais, compiladores ou ETL onde etapas a jusante exigem topologia estruturada exata em vez de saída rasterizada aproximada.
- **Quando evitar:** Efeitos visuais puramente em espaço de tela (como shaders de borda via Sobel/depth-normal) onde nenhuma ferramenta posterior precisa de topologia vetorial ou metadados de profundidade oclusa.
- **Verificação:** Confirme que a geometria de saída gerada (traços visíveis, segmentos oclusos, valores de profundidade de oclusão e tiras encadeadas) permanece idêntica ou geometricamente equivalente em todas as cenas de teste após as mudanças.

### Trade-Offs

- **Geração topológica de traços na CPU vs. detecção de bordas NPR em espaço de imagem na GPU?** Filtros em espaço de imagem na GPU são muito mais rápidos para contornos finais em pixel, mas não entregam nativamente geometria vetorial editável, linhas oclusas com contagem de profundidade nem entrada para Geometry Nodes como o LineArt na CPU.
- **Modificador embutido (LineArt -> Grease Pencil) vs. motor de render separado (FreeStyle)?** Embutir o LineArt como modificador destrava composição com Grease Pencil e Geometry Nodes, mas acopla sua latência de cálculo diretamente à avaliação interativa da cena e a exportadores como FBX.

### Erros Comuns e Anti-Padrões

- Presumir que 'CPU = inerentemente lento, precisa reescrever na GPU' antes de medir se bugs algorítmicos e contenção de locks explicam mais de 95% do tempo na CPU.
- Fazer benchmark de um modificador apenas isolado ignorando como chamadores como exportadores o acionam em grafos de dependência com muitos objetos.

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (pipeline-architecture): Ilustra a Arquitetura em Pipeline de FSA2 em um motor gráfico: cada estágio discreto (carregar, projetar, dividir em tiles, intersectar, ocluir, encadear, emitir) transforma a geometria de forma limpa, facilitando instrumentação por estágio.
- **[confirms] philosophy-design** (designing-for-performance): Alinha-se ao Cap. 20 de APOSD: antes de fazer mudanças arquiteturais invasivas, meça o caminho crítico real ponta a ponta.

---

## 2. Primeira Lei de Dawson: Combinações O(n²) Não Testadas e o Ganho de 76× com Muitos Objetos

- **Seção original:** Let's speed it up some more then! — Quadratic Scaling & Dawson's First Law
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/blender-lineart-optimizations#quadratic-scaling-dawsons-law

> **Em linguagem simples:** Por que uma cena de teste levava 40 segundos por quadro enquanto quatro cenas padrão tinham média de 175 ms? Combinar muitos objetos LineArt com linhas de contorno de sombra ativou uma escala O(n²) não testada por número de objetos — confirmando a Primeira Lei de Dawson. Corrigir apenas as buscas quadráticas via mapa derrubou essa cena de 39.577 ms para 1.900 ms (20,8×) em um único passo, e o PR completo levou a 522 ms (75,8×).

### Teoria Completa e Raciocínio

Aras seguiu um ciclo clássico e disciplinado de otimização — reunir várias cenas de teste, fazer profiling, ver o que está lento e corrigir — resultando em um pull request já integrado para o futuro Blender 5.4. Contudo, ao apresentar os gráficos de benchmark em um Apple M4 Max, ele separou deliberadamente uma cena específica da média geométrica das outras 4 cenas: as 4 cenas padrão caíram de 175 ms para 65 ms (2,69× mais rápido, resumido por Aras como ~2,5×), enquanto a cena separada começava em impressionantes 39.577 ms (~40 segundos por quadro).

O vilão era um ponto cego clássico de testes combinatórios: a cena excluída combinava muitos objetos com LineArt aplicado e a opção de gerar linhas em contornos de sombra ('plz lines on shadow boundaries') ativada. Como essa combinação específica nunca havia sido testada para performance em escala, complexidade quadrática O(n²) em relação à quantidade de objetos sobreviveu em vários pontos do código.

Aras cita literalmente a Primeira Lei da Computação de Dawson: 'O(n^2) é o ponto ideal dos algoritmos que escalam mal: rápido o suficiente para chegar à produção, mas lento o suficiente para fazer tudo cair quando chega lá.' Em arquivos pequenos de teste de desenvolvedores com poucos objetos, varreduras lineares dentro de loops por objeto terminam em milissegundos e nunca disparam alertas. Quando uma cena real junta centenas ou milhares de objetos com contornos de sombra, n² explode em travamentos de 40 segundos.

O gráfico empírico da cena com muitos objetos torna o impacto inequívoco: o primeiríssimo passo de otimização — 'Map lookups' — derrubou o tempo por quadro de 39.577 ms direto para 1.900 ms, uma aceleração de 20,8× (redução de 95,2% no tempo) apenas eliminando buscas quadráticas, além de reduzir em 21,1% a média geométrica das 4 cenas padrão (175 ms → 138 ms). Melhorias subsequentes em contenção, carregamento de objetos, alocação, sombras e encadeamento levaram a cena com muitos objetos até 522 ms (~0,5 segundo por quadro, um ganho total de 75,8×).

### Princípio e Regra

- **Teste Expoentes de Escala em Combinações de Features, Não Só em Entradas Típicas:** Combine sempre benchmarks de média geométrica representativos com testes de estresse combinatórios com N alto (grande contagem de entidades × flags opcionais) para que loops O(n²) falhem alto no desenvolvimento em vez da produção. *(Pela Primeira Lei de Dawson, algoritmos O(n²) escondem-se com facilidade atrás de N pequeno ou flags padrão; separar benchmarks de escala extremos da média geométrica mantém visíveis tanto a performance cotidiana quanto os penhascos catastróficos de escala.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O pull request já foi integrado para o futuro Blender 5.4; Aras descreve as otimizações como 'nada sofisticado ou muito interessante, para ser honesto'.
- Nas 4 cenas de teste (média geométrica, Apple M4 Max): Inicial 175 ms -> Final 65 ms (~2,5× mais rápido; razão exata 2,69×).
- A cena excluída tinha muitos objetos com LineArt aplicado + opção de linhas nos contornos de sombra ('plz lines on shadow boundaries') ativada; combinação não testada tinha complexidade quadrática com a contagem de objetos em vários lugares.
- Cita a Primeira Lei de Dawson: 'O(n^2) is the sweet spot of badly scaling algorithms: fast enough to make it into production, but slow enough to make things fall down once it gets there.'
- Na cena com muitos objetos (Apple M4 Max): Inicial 39.577 ms -> Map lookups 1.900 ms -> Final Endpoint link 522 ms ('40 segundos por quadro -> meio segundo por quadro').

**O que inferimos para engenharia:**
- Reportar uma única métrica agregada misturando todas as cenas esconderia um penhasco de 40 segundos (se com pouco peso) ou afogaria ganhos sutis de 5–10% em cenas normais (se com peso alto); reportar a média geométrica de cenas padrão ao lado de gráficos dedicados de estresse é uma prática superior de benchmark.
- Checagens automáticas de regressão de complexidade (rodar a mesma matriz de flags em N=100 e N=1.000 e alertar qualquer razão de tempo >25× em vez de ~10×) pegam violações da Primeira Lei de Dawson antes do merge.

*A refatoração em C++ de varredura linear para hash map e o teste de expoente de escala 10× abaixo são criações originais ilustrando como eliminar e prevenir buscas O(n²) da Primeira Lei de Dawson.*

### Exemplo Prático (Exemplo Criado para Ensino): Substituindo Buscas O(n²) por Objeto por Map Lookups O(1) + Guarda de Expoente de Escala

- **Cenário:** Um passo de contorno de sombra resolve cada aresta gerada de volta aos metadados do objeto de origem. Com 10 objetos leva <1 ms, mas com 2.000 objetos a busca linear na lista de objetos cria um penhasco quadrático de 40 segundos.
- **Implementação:** Construa um hash map plano (`ObjectKey -> ObjectIndex`) uma única vez no carregamento dos objetos para que os passos de sombra e arestas façam consultas O(1) em vez de varreduras O(n) dentro de loops, e aplique um teste de razão de escala entre N e 10×N.

```text
// BEFORE: O(N_objects * N_edges) — passes tiny tests, collapses at scale
ObjectInfo* find_object_linear(Span<ObjectInfo> objs, ObjectID id) {
  for (ObjectInfo& o : objs) { if (o.id == id) return &o; } // O(n) per lookup!
  return nullptr;
}

// AFTER: O(N_objects) build once + O(1) map lookup per edge/shadow check
Map<ObjectID, int> build_object_index(Span<ObjectInfo> objs) {
  Map<ObjectID, int> index;
  index.reserve(objs.size());
  for (int i = 0; i < objs.size(); ++i) index.add_new(objs[i].id, i);
  return index;
}

// CI Dawson's First Law Guard (feature flag matrix: shadows=ON/OFF):
// Measure t(N=200) vs t(N=2000). Linear ~10x; O(n log n) ~13x; O(n^2) ~100x.
// FAIL if t(2000) / t(200) > 25.0
```

- **Resultado:** Elimina explosões quadráticas por número de objetos na hora (espelhando a queda de 39.577 → 1.900 ms de Aras) e impede futuros PRs de reintroduzir silenciosamente loops O(n²) sob flags opcionais.

### Como Aplicar Passo a Passo

1. Liste cada modo opcional ou flag de modificador (ex.: contornos de sombra, profundidade de oclusão, filtros multi-coleção) e construa ao menos uma cena de estresse com alta contagem de entidades testando combinações não padrão.
2. Mantenha benchmarks de estresse extremo separados da média geométrica das cenas típicas para que penhascos catastróficos não fiquem escondidos nem distorçam ganhos cotidianos.
3. Inspecione perfis na cena de estresse procurando varreduras lineares em loops internos (`find`, travessia de listas encadeadas, buscas repetidas em arrays de objetos/arestas) e substitua por hash maps pré-indexados ou IDs inteiros diretos.
4. Adicione um teste automático de expoente de escala comparando o tempo em N vs. 10×N para barrar qualquer regressão O(n²) antes da release.

- **Onde usar:** Qualquer sistema em que a contagem de entidades possa variar em 3 ou mais ordens de grandeza (10 a 10.000+ objetos, nós, serviços, linhas ou arquivos) e flags opcionais habilitem passos cruzados entre entidades.
- **Quando evitar:** Conjuntos minúsculos com limite superior garantido (ex.: <=8 slots fixos de enum ou <=16 elementos na pilha) onde uma varredura linear contígua vence o custo de hash e indireção de um hash map na cache L1.
- **Verificação:** Execute o benchmark de estresse em N e 10×N com flags opcionais ligadas (ex.: sombras ativadas) e confirme que o tempo escala quase linearmente (~10–15×) em vez de quadraticamente (~100×).

### Trade-Offs

- **Índice hash map pré-construído vs. manter varreduras lineares simples de objetos?** Um hash map adiciona custo modesto de construção e memória em cenas minúsculas, mas no benchmark de Aras 'Map lookups' melhorou TANTO a média geométrica de 4 cenas (175 → 138 ms) quanto a cena de estresse com muitos objetos (39.577 → 1.900 ms).
- **Incluir o outlier de estresse na média geométrica vs. acompanhá-lo em um gráfico separado?** Separar a cena de muitos objetos com sombras impede que um outlier de 75,8× de O(n²) distorça o sinal de 2,69× nas cenas normais, ao mesmo tempo que dá visibilidade de primeira classe à escalabilidade de pior caso.

### Erros Comuns e Anti-Padrões

- Testar performance apenas com flags padrão e cenas pequenas de demonstração, deixando bugs O(n²) em recursos secundários (como linhas de contorno de sombra) irem para produção sem aviso.
- Micro-otimizar aritmética ou instruções SIMD no loop interno enquanto uma busca O(n²) externa ainda consome 95% do tempo do quadro.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (while-you-are-coding): Confirma diretamente o Cap. 7 de PRAG ('Velocidade de Algoritmos'): sempre estime e verifique o crescimento Big-O com N realista antes de lançar, pois O(n²) parece benigno em entradas pequenas e explode em produção.
- **[extends] modal-multimodal-inference-python-dict** (python-dict-cache-fix): Espelha o tema do ART-25 em um domínio totalmente diferente (inferência GPU vs. geometria CPU no Blender): trocar buscas repetitivas por um simples map/dict entrega ganhos massivos antes de mexer em subsistemas complexos de baixo nível.

---

## 3. 12 Passos Incrementais, Contenção de Locks em Múltiplos Núcleos e Por Que Palpites de Especialistas Falham

- **Seção original:** Let's speed it up some more then! — Optimization Breakdown, Lock Contention & Stopping Criteria
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/blender-lineart-optimizations#profiling-vs-intuition-and-core-scaling

> **Em linguagem simples:** Quem conhecia bem o LineArt presumia que a construção da quad-tree era o principal gargalo — mas no benchmark de 12 passos de Aras no Apple M4 Max, mudar a árvore foi apenas o penúltimo passo (economizando só 7 ms). Ganhos muito maiores vieram de corrigir buscas O(n²) e remover contenção de locks/alocação que era tolerável em CPUs de 4 threads há dez anos, mas trava CPUs de 16+ threads hoje.

### Teoria Completa e Raciocínio

Os dois gráficos em cascata medidos em um Apple M4 Max registram o impacto cumulativo exato de todas as 12 otimizações incrementais integradas para o Blender 5.4 (listadas como média geométrica de 4 cenas / cena com muitos objetos em milissegundos): (0) Initial: 175 / 39.577; (1) Map lookups: 138 / 1.900; (2) Per-thread free lists: 105 / 1.340; (3) Tri bounds: 91 / 1.307; (4) Object loading: 91 / 1.072; (5) Batch allocation: 91 / 804; (6) Per-thread markers: 90 / 780; (7) Parallel shadows: 87 / 638; (8) Tile limit 192: 80 / 625; (9) Faster rounding: 76 / 625; (10) Skip shadow line link: 76 / 581; (11) Change tree build: 69 / 571; e (12) Endpoint link: 65 / 522 ms.

Ler esses 12 passos revela a primeira grande lição de engenharia de Aras: não tente adivinhar qual é a parte mais lenta nem a maior otimização possível. Pessoas com conhecimento direto do código do LineArt tinham a impressão de que construir a estrutura de aceleração era o gargalo principal. Na prática, 'Change tree build' foi apenas o penúltimo passo — cortando 76 → 69 ms (−7 ms) na média geométrica de 4 cenas e 581 → 571 ms (−10 ms) na cena com muitos objetos. Enquanto isso, ganhos muito mais fáceis e maiores estavam em outros lugares: 'Map lookups' (−37 ms / −37.677 ms), 'Per-thread free lists' (−33 ms / −560 ms), 'Tri bounds' (−14 ms / −33 ms), 'Object loading' (0 ms / −235 ms), 'Batch allocation' (0 ms / −268 ms) e 'Parallel shadows' (−3 ms / −142 ms).

A segunda lição de Aras trata da evolução do hardware: algoritmos e primitivas de sincronização escritos para 'apenas um punhado' de núcleos de CPU no passado não escalam necessariamente para contagens modernas de núcleos. Um mutex que não incomodava há dez anos, quando uma máquina típica tinha ~4 threads, vira hoje o gargalo real em máquinas de 16+ threads (como um Apple M4 Max). Essa dinâmica aparece direto nos passos do gráfico voltados a contenção e alocação compartilhada: 'Per-thread free lists' sozinho cortou 33 ms da média geométrica de 4 cenas (23,9% do tempo restante) e 560 ms da cena de muitos objetos, complementado por 'Batch allocation' (−268 ms em muitos objetos), 'Per-thread markers' (−1 ms / −24 ms) e 'Parallel shadows' (−3 ms / −142 ms).

Por fim, Aras destaca uma regra pragmática de parada. Mesmo reconhecendo que ainda há mais otimizações possíveis no LineArt, ele considerou o PR 'bom o suficiente por enquanto' ao atingir um raro ganho triplo: execução mais rápida, menor uso de memória e menor quantidade de código. Otimizar até a complexidade explodir é uma armadilha; integrar primeiro melhorias limpas, menores e mais econômicas em memória deixa a base mais saudável para qualquer rodada futura.

### Princípio e Regra

- **Elimine Contenção Antes de Reescrever Algoritmos e Pare Enquanto o Código Encolhe:** Ordene os hotspots do profiler nas cargas típicas e de estresse — atacando complexidade O(n²) e contenção de locks/alocação em 16+ threads antes de mexer em estruturas de dados complexas — e entregue quando velocidade, memória e simplicidade de código melhoram juntas. *(Contenção de locks e alocadores compartilhados serializam silenciosamente pipelines multicore e rendem ganhos altos e de baixo risco via listas livres por thread e alocação em lote; parar na fronteira do ganho triplo captura a maior parte do benefício sem sobrecarregar mantenedores com micro-otimizações frágeis.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Progressão exata da média geométrica de 4 cenas no Apple M4 Max (ms): Initial 175 -> Map lookups 138 -> Per-thread free lists 105 -> Tri bounds 91 -> Object loading 91 -> Batch allocation 91 -> Per-thread markers 90 -> Parallel shadows 87 -> Tile limit 192 80 -> Faster rounding 76 -> Skip shadow line link 76 -> Change tree build 69 -> Endpoint link 65.
- Progressão exata da cena com muitos objetos no Apple M4 Max (ms): Initial 39.577 -> Map lookups 1.900 -> Per-thread free lists 1.340 -> Tri bounds 1.307 -> Object loading 1.072 -> Batch allocation 804 -> Per-thread markers 780 -> Parallel shadows 638 -> Tile limit 192 625 -> Faster rounding 625 -> Skip shadow line link 581 -> Change tree build 571 -> Endpoint link 522.
- Lição 1: Não adivinhe gargalos — pessoas com conhecimento do código do LineArt achavam que a construção da estrutura de aceleração era o gargalo principal, mas ela é apenas o penúltimo passo nos gráficos, enquanto ganhos mais fáceis e importantes estavam em outros pontos (como contenção de locks).
- Lição 2: Algoritmos escritos para 'apenas um punhado' de núcleos (~4 threads há dez anos) não escalam necessariamente para CPUs modernas de 16+ threads, transformando mutexes antes inofensivos no gargalo real.
- Critério de parada: Embora ainda existam mais otimizações possíveis no LineArt, este PR parou em 'bom o suficiente por enquanto' quando ficou mais rápido, usou menos memória e resultou em menos código.

**O que inferimos para engenharia:**
- Note como cada otimização reage de forma distinta às cargas: `Object loading` (−235 ms), `Batch allocation` (−268 ms) e `Skip shadow line link` (−44 ms) deram 0 ms de diferença visível na média geométrica de 4 cenas, mas cortaram 547 ms somados na cena com muitos objetos e sombras — provando por que otimizar com uma única cena deixa passar dores reais.
- Registrar cada commit incrementalmente em um gráfico em cascata facilita muito a revisão de código e evita 'ilusões de PR empacotado', em que uma regressão acidental fica escondida atrás do ganho de outro commit.

*O padrão C++ de pool com free-list/slab por thread abaixo é uma criação original ilustrando como substituir um pool com mutex da era de 4 threads por listas livres por thread sem lock e alocação em lote em CPUs de 16+ threads.*

### Exemplo Prático (Exemplo Criado para Ensino): Substituindo uma Free List Global com Mutex por Free Lists por Thread e Alocação em Lote

- **Cenário:** Um pool de workers de geometria escrito há dez anos aloca segmentos de linha de uma free list compartilhada protegida por `std::mutex`. Em 4 threads mal aparecia; em um Apple M4 Max de 16 núcleos, a contenção de lock trava as threads trabalhadoras.
- **Implementação:** Dê a cada thread trabalhadora sua própria free list local apoiada por blocos contíguos de tamanho fixo (ex.: 1.024 nós por slab). As threads alocam e reciclam nós com zero locks no caminho quente, unindo ou liberando slabs apenas nas fronteiras de estágio.

```text
template <typename T, size_t BatchSize = 1024>
struct ThreadLocalPool {
  struct Chunk { T items[BatchSize]; size_t used = 0; };
  std::vector<std::unique_ptr<Chunk>> chunks;
  T* free_head = nullptr;

  // Zero mutexes on the hot path across 16+ cores:
  T* alloc() {
    if (free_head) {
      T* node = free_head;
      free_head = *reinterpret_cast<T**>(node);
      return node;
    }
    if (chunks.empty() || chunks.back()->used == BatchSize) {
      chunks.push_back(std::make_unique<Chunk>()); // Batch allocation!
    }
    return &chunks.back()->items[chunks.back()->used++];
  }
  void release(T* node) {
    *reinterpret_cast<T**>(node) = free_head;
    free_head = node;
  }
};
```

- **Resultado:** Elimina ping-pong de mutex entre núcleos e overhead de heap por nó, reproduzindo o ganho combinado dos passos 'Per-thread free lists' (−33 ms média / −560 ms estresse) e 'Batch allocation' (−268 ms estresse) de Aras enquanto simplifica o gerenciamento de tempo de vida.

### Como Aplicar Passo a Passo

1. Capture um perfil de amostragem de CPU E um trace de contenção de locks/off-CPU em uma CPU moderna de 16+ threads antes de discutir qual subsistema reescrever.
2. Meça cada otimização como um passo isolado em uma tabela cascata cumulativa cobrindo tanto benchmarks padrão (média geométrica) quanto de estresse.
3. Priorize correções estruturais de contenção (free lists por thread, marcadores por thread, alocação em lote, paralelização de passos seriais como sombras) antes de ajustar ou reescrever estruturas de aceleração espacial.
4. Verifique uso de memória e tamanho do diff a cada marco; pare e faça merge ao atingir um platô limpo de 'mais rápido + menos memória + menos código' em vez de complicar demais pelos últimos 5%.

- **Onde usar:** Qualquer motor ou serviço multithread em C/C++/Rust/Go originalmente escrito na era de 2–4 núcleos que hoje roda em estações de trabalho ou servidores de 16–128 threads.
- **Quando evitar:** Cargas single-threaded ou pipelines limitados por I/O onde a contenção de locks em CPU é zero e pools por thread apenas aumentariam a retenção de pico de memória sem acelerar a execução.
- **Verificação:** Compare a eficiência de escala em 1, 4, 8 e 16+ threads junto ao pico de memória RSS e ao saldo líquido de linhas de código; confirme que o tempo real cai de forma limpa em 16+ threads sem regressões em nenhuma cena.

### Trade-Offs

- **Pools/marcadores por thread vs. pool único compartilhado com mutex?** Pools por thread eliminam contenção de locks entre núcleos e ping-pong de cache lines em CPUs de 16+ threads, ao custo de leve fragmentação de memória por thread caso os blocos em lote sejam grandes demais.
- **Integrar PR 'bom o suficiente por enquanto' com ganho triplo vs. perseguir cada ganho teórico?** Integrar um PR menor, mais limpo e com menos memória entrega ganho imediato de 2,7×–75,8× para usuários do Blender 5.4 com baixo risco de revisão e manutenção, deixando reescritas profundas como passos opcionais futuros.

### Erros Comuns e Anti-Padrões

- Começar um sprint de otimização reescrevendo a estrutura de dados mais 'interessante' (como a quad-tree) com base em folclore do time em vez de evidência do profiler.
- Deixar mutexes globais de dez anos intocados enquanto se faz benchmark apenas com poucas threads ou sem checar traces de espera de lock em máquinas de 16+ núcleos.

### Conexões no Cérebro

- **[confirms] philosophy-design** (designing-for-performance): Confirmação clássica do Cap. 20 de APOSD: meça antes de otimizar, foque no caminho crítico real e prefira simplificações limpas de design que aceleram o código enquanto reduzem a complexidade.
- **[updates] pragmatic-programmer** (concurrency): Atualiza o Cap. 6 de PRAG sobre concorrência para estações de trabalho de 2026 com muitos núcleos: mutexes em estado compartilhado que funcionavam bem em 4 threads falham em 16+ threads e exigem estado isolado por thread.

---

## 4. Ofício, Motivação e Sistemas Open-Source Maduros em um Futuro de 'Lollums' (LLMs)

- **Seção original:** Aside: what's the point in a lollum future?
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/blender-lineart-optimizations#maintaining-mature-systems-in-ai-era

> **Em linguagem simples:** Em um aparte sincero do fim de 2026, Aras brinca que 'LLM' deveria ser pronunciado 'lollum' (como Gollum) e expressa a tensão existencial real sentida por engenheiros veteranos de sistemas: se enxames de agentes parecem gerar aplicativos inteiros por prompt, qual é o sentido de otimizar com cuidado projetos de décadas como o Blender?

### Teoria Completa e Raciocínio

Logo após documentar uma vitória clássica e meticulosa de engenharia de performance em C/C++ para o Blender 5.4, Aras encerra seu post de dezembro de 2026 com um aparte incomumente franco intitulado 'what's the point in a lollum future?' (propondo pronunciar 'LLM' como 'lollum', parecido com Gollum). Em vez de escrever um manifesto triunfalista a favor ou contra ferramentas de IA, ele expressa incerteza genuína sobre como a engenharia de software será daqui a apenas um ou dois anos.

Ele aponta diretamente para o choque psicológico vivido por mantenedores de projetos maduros e profundamente engenheirados: quando 'aparentemente aplicativos inteiros podem ser criados via prompt, com enxames de agentes ou o que seja', contribuidores veteranos naturalmente se perguntam se projetos 'antigos' como o Blender ainda fazem sentido. Ele descreve o próprio estado emocional como 'uma mistura muito estranha de curiosidade, desmotivação, empolgação, perplexidade, tristeza, raiva e confusão. Alguns dias parece passar por todos os cinco estágios do luto ao mesmo tempo', concluindo simplesmente: 'Enfim. Vamos ver o que acontece.'

Lida em conjunto com a metade técnica do próprio artigo, essa tensão traz uma lição prática importante para líderes de engenharia e contribuidores individuais. Sistemas open-source maduros como o Blender carregam décadas de contratos interoperáveis (Grease Pencil desde 2008, FreeStyle desde 2013, LineArt desde 2021, Geometry Nodes desde 2024), ativos reais de produção e interações sutis de concorrência e algoritmos que aplicativos gerados de demonstração raramente enfrentam. Ainda assim, ignorar a desmotivação de mantenedores é um risco real: reconhecer com honestidade o impacto emocional — enquanto se continua valorizando ofício verificável que deixa software real mais rápido, leve e simples — ajuda times a se adaptar sem esgotamento nem abandono de infraestrutura crítica.

### Princípio e Regra

- **Ancore o Ofício em Sistemas Maduros em Impacto Mensurável no Mundo Real:** Reconheça com honestidade o impacto psicológico dos enxames de agentes de IA nos times de engenharia, enquanto ancora o trabalho em resultados verificáveis para usuários (velocidade, memória, confiabilidade e código mais simples e manutenível) que apps gerados de demonstração não substituem automaticamente. *(Fingir que a disrupção de IA é trivial afasta engenheiros veteranos, enquanto assumir prematuramente que sistemas maduros são obsoletos abandona infraestrutura de alto impacto usada diariamente em produção.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Propõe pronunciar 'LLM' como 'lollum' (parecido com Gollum) no final de 2026.
- Questiona 'qual o sentido de fazer qualquer coisa?' e se ainda faz sentido projetos 'antigos' como o Blender existirem quando aparentemente aplicativos inteiros podem ser criados via prompt com enxames de agentes.
- Admite não saber como prosseguir nem como tudo estará em um ou dois anos; descreve sentir 'uma mistura muito estranha de curiosidade, desmotivação, empolgação, perplexidade, tristeza, raiva e confusão' e 'passar por todos os cinco estágios do luto ao mesmo tempo'.

**O que inferimos para engenharia:**
- O próprio contraste dentro do post de Aras responde parcialmente à pergunta: apps greenfield gerados por prompt raramente lidam com 18 anos de formatos DCC retrocompatíveis, orçamentos de memória multicore ou regressões reais de 75,8× — portanto, habilidades profundas de profiling e simplificação seguem de alto impacto, seja executadas por humanos sozinhos ou com apoio de IA.
- Líderes de engenharia à frente de times veteranos em 2026+ devem tratar moral e identidade de ofício abertamente (espelhando o conselho de Feathers para times sobrecarregados em código legado) em vez de enquadrar adoção de IA apenas como mandato de ferramenta.

*A matriz de avaliação abaixo é uma criação original ajudando mantenedores a decidir onde sistemas maduros exigem otimização cuidadosa e verificada vs. onde prototipagem agêntica realmente se encaixa.*

### Exemplo Prático (Exemplo Criado para Ensino): Matriz de Valor de Código Maduro e Triagem de Delegação para IA

- **Cenário:** Um time veterano de C++/sistemas que mantém um motor de produção de 15 anos sente-se desmotivado vendo demos de agentes de IA criarem apps greenfield em horas e se pergunta onde seu ofício ainda importa.
- **Implementação:** Conduza uma triagem trimestral concreta separando (a) ferramentas descartáveis greenfield onde enxames de agentes brilham, (b) gargalos em sistemas maduros guiados por profiling e harnesses de benchmark, e (c) retrospectivas explícitas do time tratando moral e evolução do ofício.

```text
MATURE SYSTEM TRIAGE (2026+ ENGINEERING TEAMS):
[1] High-Leverage Human/Verified Craft (Keep Deep Ownership):
    - Cross-version compatibility & real user file ecosystems (e.g., 2008-2026)
    - Multi-core profiling, lock contention, memory budgets, O(n^2) hunting
    - Triple-win simplifications (faster + less memory + smaller code)
[2] Safe AI/Agent Acceleration (With Strict Benchmark Harness):
    - Synthetic combinatorial stress-scene generators (high N x feature flags)
    - Automated profiling-waterfall plotting & regression bisection scripts
[3] Team Health Check:
    - Normalize candid discussion of AI uncertainty without hype or fatalism
```

- **Resultado:** Canaliza a incerteza existencial em trabalho concreto e verificável — preservando a profundidade dos veteranos onde ela gera juros compostos enquanto usa automação com segurança em geradores de cenas de estresse e harnesses de medição.

### Como Aplicar Passo a Passo

1. Meça e celebre ganhos concretos para usuários em sistemas maduros (cortes de latência, economia de memória, remoção de código) para manter tangível o valor do ofício de manutenção.
2. Crie espaço explícito para engenheiros expressarem reações mistas às ferramentas de código com IA em vez de impor entusiasmo cego ou rejeição total.
3. Combine intuição humana de sistemas com harnesses automatizados de estresse para que humanos e assistentes de IA sejam julgados pela mesma cascata empírica de benchmarks.

- **Onde usar:** Comunidades open-source, times de engenharia de produtos maduros e lideranças técnicas lidando com moral, identidade de ofício e priorização de manutenção na era da IA.
- **Quando evitar:** Não confunda franqueza emocional com um argumento técnico para ignorar ferramentas de IA por completo, nem use hype de IA para descartar disciplina de profiling e manutenção.
- **Verificação:** Verifique se PRs humanos e assistidos por IA em subsistemas maduros cumprem exatamente as mesmas barras de benchmark, memória e tamanho de código.

### Trade-Offs

- **Continuar investindo em ecossistemas maduros (como o Blender) vs. apostar em substitutos greenfield gerados por IA?** Apps greenfield com IA nascem rápido para tarefas estreitas, mas ecossistemas maduros carregam décadas de fluxos, formatos de arquivo, plugins e casos extremos testados em batalha que não desaparecem com um prompt.
- **Discutir abertamente a incerteza da IA vs. projetar certeza artificial?** Reconhecimento honesto constrói confiança e segurança psicológica nos times, enquanto previsões dogmáticas (seja 'tudo acabou' ou 'nada mudou') corroem a credibilidade rapidamente.

### Erros Comuns e Anti-Padrões

- Equiparar 'um agente consegue gerar um app de demonstração por prompt' a 'motores de produção de décadas não precisam mais de profiling, disciplina de memória ou manutenção'.
- Descartar conflitos de motivação de engenheiros veteranos como mera resistência à mudança em vez de encarar a transição real do ofício.

### Conexões no Cérebro

- **[updates] legacy-code** (overwhelmed-morale-improvement): Atualiza o Cap. 24 de WELC ('Sentimo-nos Sobrecarregados'): no fim de 2026, a desmotivação de mantenedores não vem apenas da complexidade legada, mas de questionar o propósito do ofício diante de enxames de agentes LLM.
- **[extends] anthropic-parallel-c-compiler** (benchmark-limits-and-verification-risk): Conecta a ansiedade de Aras com enxames 'lollum' à realidade empírica do ART-01: mesmo um enxame de 16 agentes custando US$ 20 mil em um compilador de 100k linhas bateu em tetos de performance (< GCC -O0), confirmando que o ofício profundo de performance segue essencial.

---

## Diagramas e Modelos Visuais

### Figures 1 & 2 (Inspected Benchmark Charts: lineart_perf.png & lineart_many_objects_perf.png) — Cascatas das 12 Otimizações do LineArt no Blender 5.4 (Apple M4 Max, ms)

- **O que mostra:** Tempos cumulativos lado a lado (em milissegundos em um Apple M4 Max) para cada passo de otimização na média geométrica de 4 cenas (175 → 65 ms, 2,69×) e na cena de estresse com muitos objetos e sombras (39.577 → 522 ms, 75,8×).
- **Como ler:** Leia de cima para baixo conforme cada otimização se acumula sobre as anteriores. Compare a coluna esquerda (cenas típicas) com a direita (muitos objetos + contornos de sombra) para ver onde correções O(n²), contenção de locks, alocação em lote e a penúltima mudança da quad-tree realmente contribuíram.
- **Insight central:** Corrigir buscas O(n²) em mapa e contenção de locks em 16+ threads entregou a maior parte dos ganhos muito antes de tocar em 'Change tree build' (o penúltimo passo, economizando apenas 7 ms / 10 ms).

```text
Step (Blender 5.4 PR)     | 4-Scene Geomean (ms)           | Many Objects + Shadows (ms)
--------------------------+--------------------------------+-----------------------------
0. Initial                | #################### 175       | ######################### 39,577
1. Map lookups  [O(n^2)!] | ################     138 (-37) | ##                         1,900 (-37,677!)
2. Per-thread free lists  | ############         105 (-33) | #                          1,340 (-560)
3. Tri bounds             | ##########            91 (-14) | #                          1,307 (-33)
4. Object loading         | ##########            91 (  0) | #                          1,072 (-235)
5. Batch allocation       | ##########            91 (  0) | #                            804 (-268)
6. Per-thread markers     | ##########            90 ( -1) | #                            780 (-24)
7. Parallel shadows       | ##########            87 ( -3) | #                            638 (-142)
8. Tile limit 192         | #########             80 ( -7) | #                            625 (-13)
9. Faster rounding        | #########             76 ( -4) | #                            625 (  0)
10. Skip shadow line link | #########             76 (  0) | #                            581 (-44)
11. Change tree build [*] | ########              69 ( -7) | #                            571 (-10)
12. Endpoint link         | #######               65 ( -4) | #                            522 (-49)
--------------------------+--------------------------------+-----------------------------
Total Speedup (M4 Max)    | 2.69x (~2.5x) | 175 -> 65 ms   | 75.8x (~40s -> ~0.5s) | 39,577 -> 522 ms
[*] Experts guessed tree build was the main bottleneck, yet it was only step 11 of 12!
```

### Architecture Schematic (Synthesized from 'Line Art in Blender') — Pipeline CPU de 7 Estágios do Blender LineArt e Pontos de Otimização

- **O que mostra:** Como a geometria da cena flui pelos 7 estágios CPU do LineArt (mais o passo opcional de sombra na perspectiva da luz) para gerar traços de Grease Pencil e entradas para Geometry Nodes, mapeando onde as 12 otimizações de Aras atuaram.
- **Como ler:** Acompanhe o pipeline de geometria de cima para baixo, dos objetos da cena aos traços de Grease Pencil; as anotações à direita indicam quais otimizações do PR aceleraram cada estágio ou camada transversal.
- **Insight central:** Estruturas transversais (consultas O(1) em mapa, free lists por thread, alocação em lote, marcadores por thread) impactaram vários estágios ao mesmo tempo — explicando por que superaram o ajuste de qualquer estágio geométrico isolado.

```text
  [Scene Objects: Meshes, Vertices, Triangles, Edges]
                         |
  1. Load Geometry ------+--> [Map lookups (O(n^2)->O(1)), Object loading, Batch allocation]
                         v
  2. Project & Cull -----+--> [Camera clip-space projection, Tri bounds, Faster rounding]
                         v
  3. Quad-Tree Tiles ----+--> [Tile limit 192, Change tree build (only step 11/12!)]
     & 4. Tri Intersect  |    (Cross-cutting: Per-thread free lists & Per-thread markers)
                         v
  5. Line Occlusion -----+--> [Split partially occluded lines + record occlusion depth]
                         |
         (If Shadows ON) +--> [Light-perspective pass: Parallel shadows, Skip shadow line link]
                         v
  6. Chain Lines --------+--> [Endpoint link: join shared endpoints into longer strips]
                         v
  7. Emit Strokes -------+--> [Grease Pencil strokes -> optional Geometry Nodes (Blender 4.3+)]
```

## Impacto das Famílias de Otimização em Cargas Padrão vs. Estresse (Apple M4 Max)

| Família de Otimização | Passos Exatos nos Gráficos | Delta Média Geom. 4 Cenas | Delta Muitos Objetos + Sombras | Causa Raiz Principal Atacada |
| --- | --- | --- | --- | --- |
| Correção Algorítmica O(n²) | Map lookups | -37 ms (175 → 138 ms) | -37.677 ms (39.577 → 1.900 ms) | Varreduras quadráticas não testadas por objeto (Primeira Lei de Dawson) |
| Contenção Multicore e Memória | Per-thread free lists, Batch allocation, Per-thread markers | -34 ms (138→105, 91→91, 91→90 ms) | -852 ms (-560, -268, -24 ms) | Mutexes e alocadores da era de 4 threads travando em 16+ threads |
| Geometria, Carga e Sombras | Tri bounds, Object loading, Parallel shadows, Skip shadow line link | -17 ms (-14, 0, -3, 0 ms) | -454 ms (-33, -235, -142, -44 ms) | Carga serial de objetos/sombras e vinculação redundante de linhas de sombra |
| Árvore Espacial e Microajuste | Tile limit 192, Faster rounding, Change tree build, Endpoint link | -22 ms (-7, -4, -7, -4 ms) | -72 ms (-13, 0, -10, -49 ms) | Limiar/construção da quad-tree (chutada como #1) e encadeamento de pontas |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-12-16): Confirma a tese do Cap. 20 de Ousterhout com benchmarks concretos do Blender 5.4 em 2026: especialistas da base chutaram errado a construção da quad-tree como gargalo principal (apenas −7 ms, passo 11 de 12), enquanto medir cargas reais expôs buscas O(n²) e contenção de locks entregando 2,7×–75,8× com menos memória e menos código.
- **[CONFIRMS] pragmatic-programmer#while-you-are-coding** (2026-12-16): Confirma o Cap. 7 de PRAG sobre estimar velocidade de algoritmos via Primeira Lei de Dawson: buscas O(n²) não testadas por objeto na combinação muitos objetos + contornos de sombra passaram em testes pequenos até a produção e travaram em 39.577 ms/quadro antes de uma única correção de map lookup derrubar 20,8× para 1.900 ms.
- **[UPDATES] pragmatic-programmer#concurrency** (2026-12-16): Atualiza as diretrizes de concorrência do Cap. 6 de PRAG para estações de trabalho de 2026: mutexes e free lists compartilhadas que escalavam bem em CPUs de ~4 threads há dez anos viram gargalos primários em hardware de 16+ threads (Apple M4 Max), exigindo free lists por thread, marcadores por thread e alocação em lote.
- **[CONFIRMS] legacy-code#working-with-feedback** (2026-12-16): Confirma o princípio de Feathers no Cap. 2 de WELC sobre construir feedback empírico rápido antes de modificar subsistemas maduros: combinar um harness de média geométrica de 4 cenas com uma cena de estresse com muitos objetos permitiu a Aras validar todas as 12 mudanças incrementais com segurança e parar de forma limpa em um PR menor, mais rápido e com menos memória.
