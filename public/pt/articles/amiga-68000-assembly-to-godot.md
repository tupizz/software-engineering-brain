# ART-03 · Portando meu jogo de Amiga de 1993 para Godot com um LLM lendo o assembly 68000

> Como o Claude Code reconstruiu um port C++ de 34 mil linhas em uma noite e decodificou 72.758 linhas de assembly 68000 sem documentação via oráculos byte-idênticos no vasm, diffs de pixel e telemetria CLI — além dos bugs semânticos e peculiaridades tácitas que só um humano pegou.

- **Autor / Organização:** Rabah Shihab · Rabah Shihab
- **Publicado em:** 2026-09-01
- **Trilha:** Engenharia de Software Nativa de IA
- **Fonte Original:** https://www.babyloniantwins.com/blog/porting-a-1993-amiga-game-to-godot/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/amiga-68000-assembly-to-godot
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 21/24 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Portar software legado bare-metal com décadas de idade e sem documentação (34.000 linhas de C++ de 2010 e 72.758 linhas de assembly Motorola 68000 de 1993) para uma engine moderna sem perder o game feel ajustado à mão, quebrar invariantes ocultos de memória/mapa ou se afogar em edição hexadecimal manual e burocracia de publicação em múltiplas lojas.
- **Público-alvo:** Engenheiros staff modernizando sistemas legados, engenheiros de engines de jogos e emulação, líderes de migração assistida por IA e profissionais projetando oráculos de verificação e pipelines de release com humanos no loop para agentes de código.
- **Argumento central:** Agentes de código de fronteira com acesso ao terminal conseguem fazer engenharia reversa de bases obscuras e pouco representadas (como assembly 68000 bare-metal de Amiga de 1993) trabalhando de trás para frente a partir do código leitor e construindo oráculos em camadas — rebuilds binários byte-idênticos, comparações pixel a pixel com zero diferença e telemetria headless por CLI. Ainda assim, a velocidade supera a revisão humana, tornando fronteiras humanas explícitas indispensáveis para ambiguidades equivalentes em bytes, invariantes arquiteturais ocultos, peculiaridades não registradas de hardware/plataforma, sensação subjetiva e ações irreversíveis de publicação.
- **Progressão:** O relato evolui das origens bare-metal no Amiga 500 em Bagdá em 1993 e de um experimento em três passos no feriado de 4 de julho, para a instrumentação headless por CLI e o port de 34 mil linhas de C++ em uma noite preservando clocks e constantes de ajuste; depois para a reconstrução de um build 68000 byte-idêntico no vasm antes de decodificar todos os formatos binários e embutir o jogo retrô no moderno; encerrando com uma auditoria franca de bugs semânticos sutis, histórico tácito de input do tvOS, automação de publicação em lojas, mineração de 15 anos de reviews e honestidade epistêmica sobre afirmações não verificadas da IA.

### Como Explicar para Humanos

Pense nisso como arqueologia digital com um parceiro de laboratório incansável. Antes de traduzir 72.758 linhas de assembly de 1993 para Godot, a IA primeiro provou que conseguia reconstruir os binários originais dos disquetes byte a byte e re-renderizar cada fase com zero pixels diferentes — transformando cada palpite em fato verificável. Ela foi tão rápida que refez em uma noite uma engine C++ que levou meses, mas ainda precisou do autor original de 1993 para pegar um guarda invisível acertando através de 13 tiles de rocha, explicar uma gambiarra de uma década atrás no Apple TV que ninguém anotou e clicar no botão final de publicar.

### Como Operacionalizar em LLMs

Aplique este relato sempre que migrar software legado sem documentação com agentes de código: (1) estabeleça um oráculo de build/execução byte-idêntico ou exato do artefato legado antes de traduzir qualquer coisa; (2) instrumente o app alvo com flags CLI headless determinísticas (`--level`, `--pose`, `--drive`, `--probe`, `--screenshot`) para converter comportamento subjetivo em telemetria; (3) preserve clocks de simulação, unidades e constantes de ajuste originais em vez de 'limpá-los' prematuramente sobre primitivas idiomáticas da nova engine; (4) valide formatos extraídos contra diffs de pixel/saída e escale ambiguidades equivalentes em bytes para humanos; (5) audite limites, ordem de execução, invariantes ocultos e explicações não verificadas do LLM; e (6) mantenha barreiras rígidas de aprovação humana em ações externas irreversíveis.

## Princípios Centrais

- **Reconstrua o Oráculo Legado Byte a Byte Antes de Portar:** Fazer o código legado original compilar nos binários exatos que foram publicados transforma cada hipótese de engenharia reversa em uma comparação objetiva de bytes em vez de adivinhação.
- **Instrumente Aplicações para Execução Headless pelo Agente:** Adicionar flags CLI determinísticas para posicionamento, entrada roteirizada, inspeção de estado e captura de quadros converte verificações interativas vagas em telemetria legível por máquina.
- **Preserve Clocks, Unidades e Constantes de Ajuste Originais:** Constantes de simulação ajustadas à mão (como arrasto multiplicativo por tick ou sondas assimétricas de colisão) são acopladas ao tick rate e à rotina originais; 'limpá-las' sobre primitivas idiomáticas destrói silenciosamente o comportamento.
- **Confie no Código Leitor Mais que na Memória Humana — e Escale Empates:** Formatos binários e invariantes de execução vivem no código que os consome, não em lembranças de 30 anos; quando duas interpretações encaixam exatamente nos mesmos bytes, o agente precisa parar e perguntar a um humano.
- **O Código Sozinho Não Captura Histórico Tácito de Hardware nem Invariantes Implícitos:** Mesmo quando as equações físicas batem, gambiarras de plataforma não documentadas, limites omitidos, inversões de ordem de atualização e acoplamentos implícitos exigem testes humanos e verificação de invariantes.
- **Mantenha Barreiras Humanas em Ações Irreversíveis e Explicações Não Verificadas:** Automatize renderização determinística de assets, preenchimento de formulários e triagem de reviews, mas mantenha humanos no controle de login, aprovações de publicação/preço, revisão visual de fontes e auditoria de hipóteses plausíveis da IA.

---

## 1. Instrumentação Headless para Agentes e Port C++ Orientado a Fidelidade

- **Seção original:** Introduction, Why I tried again, How it was run & Step one: 34,000 lines of C++ in an evening
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/amiga-68000-assembly-to-godot#headless-harness-and-fast-porting

> **Em linguagem simples:** Ao dar ao Claude Code acesso ao terminal e cinco flags CLI determinísticas para dirigir e inspecionar o jogo sem um humano, o agente portou uma engine C++ de 34.000 linhas para Godot 4 em uma única noite — e manteve o game feel intacto resistindo a reescritas idiomáticas e preservando tick rates, unidades e constantes de ajuste de 15 anos literalmente.

### Teoria Completa e Raciocínio

Rabah Shihab construiu originalmente Babylonian Twins em 1993, em Bagdá, em um Amiga 500 com 512KB de RAM, sem disco rígido, ligado a uma TV, sob sanções, sem internet, sem materiais de desenvolvimento de jogos, apenas uma cópia do Amiga Hardware Reference Manual e poucas horas de eletricidade por dia (com Murtadha Salman na arte e Mahir AlSalman na música; a troca constante de disquetes e verões de 50°C queimaram seu drive três vezes). Fazer tudo 'à mão' em assembly 68000 puro significava tomar o controle total da máquina na inicialização (`move.l #$dff000,a0`, `lea save(pc),a1`, `move.w #$4000,intena(A0)` com o comentário de 1993 `'Get the system from the AMIGA'`), controlando diretamente a copper list, registradores do blitter, porta do joystick e o pino do botão de tiro no chip CIA, restaurando o SO apenas entre fases para ler o disquete. Primeiro jogo comercial feito no Iraque, ficou engavetado após o colapso da Commodore e sanções até um fórum de Amiga encontrar Shihab em 2008 pelos vídeos do irmão no YouTube; em 2010, o time o portou manualmente para iPhone em ~34.000 linhas de C++ durante meses de noites e fins de semana, passando de dois milhões de downloads.

Em 2026, depois de um LLM anterior precisar de várias rodadas com dicas um ano antes só para decifrar os mapas binários, Shihab testou deliberadamente o Claude Fable 5 no Claude Code sobre assembly raro de Amiga — apostando que baixa presença no conjunto de treino revelaria raciocínio real em vez de memorização. No feriado de 4 de julho, estruturou um plano condicional em três passos: (1) o pedido seguro de controle — portar a engine C++ de 34.000 linhas de 2010 para Godot 4; (2) o pedido injusto — reconstruir as 72.758 linhas originais de assembly 68000 quase sem comentários em Godot nos 50 Hz nativos; e (3) o pedido ganancioso — embutir a reconstrução de 1993 dentro do jogo moderno como segundo modo executável. Todos funcionaram, e o formato de fase decodificado com esforço no ano anterior saiu em uma única passagem sem nenhuma dica.

A alavanca operacional foi dar ao agente feedback em malha fechada no terminal junto com instrumentação CLI headless customizada. Logo no início, o agente adicionou cinco flags ao build Godot — `--level=<name>`, `--pose=<spec>`, `--drive=<spec>` (botões roteirizados quadro a quadro), `--probe` (dump de estado de alavancas/portões/portas/chaves) e `--screenshot=<path>` — transformando perguntas subjetivas como 'o pulo parece certo?' em telemetria legível por máquina (`drive[btw_jump:2.2] pos=(25.44, 24.04) vel=(0.00, -14.51) ground=false apex_y=22.48`). Ele também manteve duas checagens headless antes de mostrar qualquer coisa ao autor (compilar todos os scripts e montar todas as fases), enquanto rodava `vasm` e `FS-UAE` no lado do Amiga. Crucialmente, duas coisas NÃO foram automatizadas: não havia diff visual automático no port moderno (apenas revisão humana de capturas), nem qualquer teste automático de sensação de jogabilidade.

Na noite de quarta-feira, o Passo 1 avançou em ritmo impressionante — timestamps sem edição registram `22:23` scaffold Godot 4/pipeline TMX, `22:44` os dois gêmeos jogáveis (21 minutos desde projeto vazio), `23:19` todos os 38 tipos de entidades portados, `00:35` fluxo completo de telas (menus, mapa, história, save) e `02:15` exportando para macOS, iOS e Android — seguido de três dias (2 a 4 de julho) afinando o game feel com seu filho de 13 anos (arcos de pulo, tempo do trampolim, detecção de acerto amigável para botões pressionados em sequência). Duas escolhas voltadas à fidelidade evitaram desvios sutis: primeiro, manter o estado em unidades de tile (`1.0` = um tile de 48px) exatamente a 60 Hz porque o arrasto multiplicativo por tick (`GROUND_DRAG_FACTOR = 0.85f; velocity.x *= GROUND_DRAG_FACTOR`) altera silenciosamente todas as curvas de atrito e aceleração a 50 Hz vs. 60 Hz sem dar crash nem aparecer em diffs — preservando ambos os clocks (50 Hz retrô, 60 Hz moderno) para transplantar literalmente as constantes ajustadas à mão de cada versão. Segundo, recusar o `CharacterBody2D` e `move_and_slide()` padrão dos tutoriais em favor de um `Node2D` simples carregando a rotina de colisão de 150 linhas linha por linha — incluindo os dois valores de ajuste dos pés (`+ 0.5` em `var bottom := pos.y + dim.y / 2 + 0.5 + i + fraction` para centralizar os pés no tile e o `+ 0.49` em `if int(bottom) == int(pos.y + dim.y / 2 + 0.49): continue`), as duas sondas horizontais assimétricas (`var right := pos.x` e `var left := pos.x - dim.x / 4`) e os comentários de 15 anos que funcionavam como única especificação.

### Princípio e Regra

- **Instrumente Primeiro, Transplante Invariantes Literalmente:** Ao portar software legado sensível a comportamento com um agente de IA, adicione ganchos CLI headless determinísticos para dirigir e inspecionar o estado, e transplante clocks de simulação, unidades e constantes de ajuste originais literalmente em vez de reescrevê-los sobre abstrações idiomáticas do framework. *(A telemetria headless permite ao agente verificar física e transições de estado autonomamente, enquanto clocks e matemática de colisão literais impedem desvios comportamentais silenciosos que não causam crash e quase não aparecem em diffs.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Contexto do Amiga 500 em 1993: 512KB de RAM, sem HD, ligado na TV, Bagdá sob sanções, sem internet, um Amiga Hardware Reference Manual, poucas horas de luz/dia, verões de 50°C + troca de disquetes queimaram o drive 3 vezes; arte de Murtadha Salman, música de Mahir AlSalman.
- Código de inicialização bare-metal assume a máquina (`move.l #$dff000,a0`, `lea save(pc),a1`, `move.w #$4000,intena(A0)` — comentário `'Get the system from the AMIGA'`), controlando copper list, blitter, porta de joystick e pino CIA diretamente.
- Port manual de 2010 levou meses de noites/fins de semana (~34.000 linhas de C++), destaque na Apple e Google, >2M downloads.
- Claude Fable 5 no Claude Code adicionou 5 flags CLI (`--level`, `--pose`, `--drive`, `--probe`, `--screenshot`), gerando telemetria como `drive[btw_jump:2.2] pos=(25.44, 24.04) vel=(0.00, -14.51) ground=false apex_y=22.48`, além de 2 checagens headless (compilar scripts, montar fases).
- Timestamps de quarta no Passo 1: 22:23 scaffold, 22:44 gêmeos jogáveis (21 min), 23:19 todos os 38 tipos de entidades, 00:35 fluxo completo de telas, 02:15 export macOS/iOS/Android; 3 dias ajustando feel (2–4 de julho) com filho de 13 anos.
- Manteve unidades de tile de 48px, clock fixo de 60 Hz (`GROUND_DRAG_FACTOR = 0.85f` por tick; mudar o tick altera curvas de aceleração silenciosamente sem crash nem evidência em diffs) separado do clock retrô de 50 Hz, e `Node2D` puro portando a rotina de colisão de 150 linhas literalmente (com os ajustes de pé `+ 0.5` e `+ 0.49`, sondas horizontais assimétricas `right := pos.x` e `left := pos.x - dim.x / 4` e comentários originais) em vez de `CharacterBody2D` / `move_and_slide()`.

**O que inferimos para engenharia:**
- Usar uma base de arquitetura rara ou antiga como benchmark separa raciocínio real do LLM de memorização de padrões comuns.
- Em qualquer projeto de port (não só jogos), a 'modernização idiomática' de loops numéricos ou máquinas de estado críticas deve ficar para uma fase pós-paridade protegida por suítes de telemetria — nunca misturada na tradução inicial.

*O harness de verificação CLI headless abaixo é um blueprint original generalizando o padrão `--level`/`--pose`/`--drive`/`--probe`/`--screenshot` de Shihab para qualquer port legado interativo ou com estado.*

### Exemplo Prático (Exemplo Criado para Ensino): Driver CLI Headless de Telemetria para Ports Sensíveis a Comportamento

- **Cenário:** Você está portando uma simulação de passo fixo ou app interativo para uma nova engine e precisa que um agente de IA verifique curvas de movimento, gatilhos e estado visual sem um humano clicar em menus.
- **Implementação:** Exponha cinco flags CLI determinísticas que pulam menus, posicionam entidades em coordenadas exatas, injetam entradas indexadas por quadro, imprimem métricas de física/estado por tick fixo no stdout e opcionalmente salvam uma captura antes de encerrar.

```text
# 1. Pre-flight headless gates (fail fast before human review)
./engine --headless --check-scripts
./engine --headless --build-all-levels

# 2. Deterministic behavior probe (60 Hz fixed tick preserved)
./engine --headless \
  --level=level_01 \
  --pose="p1:24.0,24.0;p2:26.0,24.0" \
  --drive="jump:0..12,right:0..45" \
  --probe \
  --screenshot=/tmp/l01_jump_apex.png

# Expected machine-readable stdout:
# tick=60Hz unit=48px_tile drag=0.85/tick
# drive[jump_arc:2.2] pos=(25.44, 24.04) vel=(0.00, -14.51) ground=false apex_y=22.48
# probe switches={s1:off} doors={d1:closed} keys=[]
```

- **Resultado:** Agentes iteram rapidamente contra baselines numéricas concretas (altura de ápice, velocidade terminal, estados de gatilho) enquanto a revisão humana foca estritamente em acabamento visual e sensação subjetiva.

### Como Aplicar Passo a Passo

1. Antes de portar funcionalidades, adicione ganchos CLI determinísticos (`--level`, `--pose`, `--drive`, `--probe`, `--screenshot`) mais gates headless de compilação de scripts e montagem de conteúdo.
2. Identifique toda matemática dependente de tick rate (arrasto multiplicativo, contadores de quadro, timers) e trave a simulação alvo exatamente no passo fixo e nas unidades originais.
3. Porte loops centrais ajustados à mão (colisão, agendamento, pontuação) literalmente primeiro — preservando constantes de ajuste e comentários legados como especificação executável.
4. Agende sessões dedicadas de testes humanos logo após a paridade estrutural para capturar problemas de feel e visual que a telemetria headless não pontua.

- **Onde usar:** Ports de jogos legados, simulações em tempo real, engines de áudio/DSP, migrações de UI embarcada e qualquer port onde temporização numérica sutil define a experiência.
- **Quando evitar:** Produtos novos (greenfield) sem contrato prévio de fidelidade comportamental, nos quais abstrações nativas do framework (`CharacterBody2D`, física moderna) são uma melhoria intencional.
- **Verificação:** Compare telemetria de trajetória em passo fixo (`pos`, `vel`, `apex_y`) e dumps de estado contra o build legado no mesmo tick rate, confirmando divergência zero antes de qualquer refatoração idiomática.

### Trade-Offs

- **Portar física customizada literalmente em Node2D simples vs. adotar CharacterBody2D do Godot?** O port literal carrega peculiaridades legadas (`0.49`, sondas assimétricas) e abre mão de conveniências da engine, mas garante o feel original exato sem semanas depurando discrepâncias misteriosas de física.
- **Manter dois clocks (50 Hz retrô + 60 Hz moderno) vs. unificar em um único tick rate?** Dois clocks adicionam leve complexidade de troca ao entrar/sair de modos, mas unificar clocks quebra todas as constantes multiplicativas por tick (`0.85` por quadro) em um dos dois jogos.

### Erros Comuns e Anti-Padrões

- Deixar o agente de código 'limpar' constantes de ajuste legadas (`0.49`), offsets assimétricos ou tick rates para primitivas de tutorial antes de existirem testes de paridade.
- Confiar exclusivamente em compilação headless e sondas de telemetria pulando testes humanos para sensação, ritmo e regressões visuais.

### Conexões no Cérebro

- **[updates] legacy-code** (characterization-tests): Mostra como telemetria dirigida por CLI (`--pose`, `--drive`, `--probe`) automatiza testes de caracterização de movimento e lógica de estado legados em loops de agentes de IA.
- **[confirms] philosophy-design** (comments-describe-non-obvious): Confirma a tese de Ousterhout: quando não há testes nem docs, comentários inline explicando constantes não óbvias (`0.49`, sondas assimétricas) viram literalmente a especificação.

---

## 2. Reconstruindo um Oráculo de Build Legado Byte-Idêntico Antes de Traduzir

- **Seção original:** Step two: the 68000 assembly
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/amiga-68000-assembly-to-godot#byte-identical-oracle-reconstruction

> **Em linguagem simples:** Antes de traduzir uma única linha das 72.758 linhas de assembly 68000, o agente gastou 15 minutos fazendo os fontes de 1993 recompilarem em um Mac Apple Silicon em binários byte-idênticos aos originais — transformando toda afirmação futura sobre a base legada em uma comparação objetiva de bytes.

### Teoria Completa e Raciocínio

Na tarde de domingo, 5 de julho, Shihab entregou o verdadeiro teste de estresse: 72.758 linhas de assembly Motorola 68000 espalhadas por 26 arquivos, escritas para uma máquina de 512KB praticamente sem comentários nem documentação. Décadas de transferência haviam deteriorado o acervo — uma cópia de 2008 encurtou todos os nomes longos, quebrando cada `include` e `incbin`, e um dos cinco arquivos-fonte de fase estava cortado no meio de uma tabela de dados sem outra cópia existente.

Sem que ninguém pedisse, o agente recusou pular direto para a tradução. Primeiro, montou um toolchain moderno reproduzível (`vasm` em Mac Apple Silicon mais `FS-UAE` para boot) e iterou até a saída recém-montada bater byte a byte com os binários lançados em 1993. Timestamps sem edição: `14:34` importação dos fontes/assets/referências do Amiga, `14:49` `vasm` reproduz os binários publicados de forma byte-idêntica (15 minutos), `15:20` imagens de disco reconstruídas e `15:42` a demo reconstruída dá boot e roda no `FS-UAE`. Semanas depois, Shihab percebeu que esse passo não solicitado foi a decisão de engenharia mais importante do projeto inteiro: a partir dali, toda hipótese sobre layout de memória, assets ou comportamento podia ser decidida comparando bytes.

Alcançar paridade de bytes expôs duas armadilhas profundas de dialeto de assembler que um port ingênuo teria ignorado. Primeiro, `ASM-One` (1993) e `vasm` (moderno) codificam instruções válidas de formas distintas — por exemplo, `ASM-One` codifica `cmp #4,d0` como `CMPI` enquanto o `vasm` escolhe outro opcode igualmente válido, de modo que desabilitar otimizações é necessário, mas insuficiente. Em vez de alterar os fontes originais de 1993, o agente criou um passe de pré-processamento não destrutivo cobrindo cinco diferenças de dialeto e remapeando arquivo por arquivo os nomes encurtados. Segundo, sem linker nem relocação, os fontes de 1993 organizavam a RAM do Amiga na mão com diretivas `org` (`org $6a000`, `Mapadd: incbin"btwins:binary/L1/Map1.b"`, `org mapadd+73*1024`, `GLBtable: dc.w $3333,50,20,100`, `dc.w SahamR-grb,26` — `saham` é flecha em árabe — e `org glbtable+2*1024`, restando só 352 bytes de folga já que a Fase 1 usava 74.400 de 74.752 bytes). Como o `ASM-One` permite que `org` retroceda o contador de endereço e o `vasm` não, a primeira solução alternativa emitiu 800 bytes de zeros para um `ds.b 800` em bloco retrocedido em vez de pular 800 bytes — deslocando tudo dali em diante (incluindo a copper list) em 944 bytes, fazendo o jogo montar, dar boot e desenhar tudo errado.

Mesmo após corrigir o deslocamento de 944 bytes, cerca de 108 bytes espalhados pela área de variáveis continuaram divergindo dos arquivos publicados. O modelo apresentou uma explicação forense plausível: o `ASM-One` monta direto em memória, e os binários dos disquetes de 1993 foram gravados a partir da RAM *depois* de o jogo já ter rodado — portanto os arquivos lançados são um snapshot pós-execução com estado sujo nas variáveis, enquanto a montagem limpa zera esses bytes, e o código escreveria nessas variáveis antes de lê-las. Crucialmente, Shihab registra uma ressalva epistêmica explícita no fim do artigo: a explicação dos 108 bytes é o ponto de que ele tem menos certeza porque aceitou a explicação do LLM, seguiu adiante e nunca conferiu pessoalmente — um alerta claro de que análises forenses plausíveis da IA ainda exigem auditoria humana quando o risco importa.

### Princípio e Regra

- **Estabeleça um Build Legado Exato em Bits Antes de Mudar Uma Linha:** Antes de fazer engenharia reversa ou reescrever binários legados, construa um pré-processador de compatibilidade não destrutivo que reproduza o artefato original byte a byte, e audite explicitamente cada byte residual divergente em vez de ignorá-lo. *(Um build exato em bits comprova seu domínio sobre a semântica do toolchain, offsets de memória e integridade dos fontes originais — pegando deslocamentos silenciosos (como um erro de 944 bytes) que ainda 'montam e dão boot' enquanto corrompem dados em execução.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- 72.758 linhas de assembly 68000 em 26 arquivos, quase sem comentários nem docs; transferência de 2008 encurtou nomes quebrando includes; 1 de 5 fontes de fase cortado no meio de uma tabela de dados.
- Linha do tempo em 5 de julho: 14:34 importação dos fontes, 14:49 vasm reproduz binários publicados byte-idênticos em Mac Apple Silicon (15 min), 15:20 imagens de disco reconstruídas, 15:42 demo reconstruída dá boot e roda no FS-UAE.
- Pré-processador não destrutivo cobriu 5 diferenças de dialeto entre ASM-One e vasm (ex.: `cmp #4,d0` codificado como `CMPI` no ASM-One) e reconstruiu mapeamento de arquivos sem editar fontes de 1993.
- Layout manual com `org` (`org $6a000`, `org mapadd+73*1024`, `org glbtable+2*1024`; mapa da Fase 1 usa 74.400 de 74.752 bytes = margem de 352 bytes; `SahamR-grb` onde `saham` = flecha em árabe).
- `org` retrocedido + `ds.b 800` emitiu 800 bytes de zeros em vez de pular, deslocando código seguinte e copper list em 944 bytes (montou e deu boot, desenhou errado).
- ~108 bytes divergentes restantes na área de variáveis explicados pelo modelo como snapshot de RAM pós-execução do ASM-One (zeros inofensivos se escritos antes de lidos); autor alerta explicitamente no fim do post que nunca verificou pessoalmente essa afirmação dos 108 bytes.

**O que inferimos para engenharia:**
- Nunca editar os fontes históricos originais — mantendo toda adaptação em um pré-processador determinístico em tempo de build — preserva a proveniência e facilita provar se um bug veio de 1993 ou do script moderno.
- Sempre que um agente justificar divergências residuais de teste/bytes como 'estado sujo inofensivo' (como os 108 bytes), uma checagem estática de escrita-antes-de-leitura ou verificação na tabela de símbolos deve rodar automaticamente para evitar que histórias plausíveis escondam regressões reais.

*O pipeline não destrutivo de oráculo de build legado abaixo é um blueprint original capturando o fluxo de pré-processamento, diff de bytes e auditoria de símbolos demonstrado com ASM-One e vasm.*

### Exemplo Prático (Exemplo Criado para Ensino): Oráculo de Build Legado Não Destrutivo com Auditoria de Bytes Residuais

- **Cenário:** Você herda fontes legados sem documentação de um dialeto obsoleto de compilador/assembler junto aos binários originais e precisa de um oráculo sólido antes de portar.
- **Implementação:** Mantenha os fontes históricos somente leitura, rode um pré-processador de dialeto/caminhos para um diretório de build, monte/compile, compare cada byte de saída com os binários de referência e exija que qualquer diff diferente de zero seja mapeado a símbolos BSS/escrita-antes-de-leitura verificados.

```text
#!/usr/bin/env bash
set -euo pipefail
# 1. Never mutate archival sources (read-only mount/dir)
python3 tools/dialect_bridge.py \
  --src-ro archive_1993/ \
  --filename-map tools/2008_truncated_map.json \
  --out build/preprocessed/

# 2. Build with modern assembler (optimizations disabled + dialect shims)
vasmm68k_mot -Fhunkexe -no-opt build/preprocessed/level1.s -o build/level1.bin

# 3. Byte-for-byte diff + automated audit of any residual mismatch
python3 tools/audit_byte_diff.py \
  --built build/level1.bin \
  --shipped archive_1993/shipped/level1.bin \
  --symbols build/level1.sym \
  --allow-dirty-ram-only-if-write-before-read
```

- **Resultado:** Detecta imediatamente bugs silenciosos de layout/offset (como um deslocamento de 944 bytes por `org` retrocedido + `ds.b`), mantém os fontes de 1993 intactos e converte alegações não verificadas de 'snapshot sujo' em provas auditadas de símbolos.

### Como Aplicar Passo a Passo

1. Congele a árvore original de fontes legados como somente leitura e colete todos os binários publicados ou saídas de referência como verdade-base.
2. Escreva uma camada determinística de pré-processamento/shim para cobrir dialetos obsoletos de compilador/assembler e caminhos quebrados em vez de editar arquivos legados na mão.
3. Itere até o binário reconstruído bater byte a byte com o original (e dar boot/executar limpo em emulador ou runtime de referência).
4. Para quaisquer diferenças residuais de bytes, verifique via mapa de símbolos e análise de fluxo de controle em vez de aceitar uma narrativa plausível do LLM sem checar.

- **Onde usar:** Preservação de software retrô/embarcado, migrações de assembly/COBOL/Fortran, upgrades de compilador e engenharia reversa de binários legados com artefatos de referência preservados.
- **Quando evitar:** Migrações sem nenhum binário de referência ou tráfego/saída de produção para validar, ou onde reconstruir o toolchain leva mais tempo que reespecificar um módulo trivial do zero.
- **Verificação:** Confirme paridade via `cmp` / `sha256sum` entre os binários recém-compilados e os publicados (com eventuais bytes residuais explicados por símbolos verificados de escrita-antes-de-leitura) e valide o boot limpo no emulador de referência.

### Trade-Offs

- **Investir antes em um build legado byte-idêntico vs. pular direto para traduzir na nova linguagem?** Gastar 15 a 60 minutos reconstruindo o toolchain legado parece um desvio quando os binários já existem, mas paga dividendos enormes ao transformar toda disputa futura de engenharia reversa em teste objetivo imediato.
- **Manter um pré-processador de dialeto vs. alterar os fontes legados no lugar?** Um pré-processador adiciona um pequeno passo de build, mas preserva os fontes históricos intactos e isola toda suposição de tradução moderna em um único script auditável.

### Erros Comuns e Anti-Padrões

- Assumir que 'montou e deu boot no emulador' prova correção de layout — um deslocamento de 944 bytes por `org` retrocedido + `ds.b` ainda montou e deu boot enquanto corrompia a copper list.
- Aceitar uma narrativa forense convincente do LLM (como 'esses 108 bytes divergentes são RAM suja inofensiva escrita antes de lida') sem verificar de forma independente.

### Conexões no Cérebro

- **[updates] legacy-code** (working-with-feedback): Estende o princípio de editar-e-rezar vs. cobrir-e-modificar de Feathers para ports bare-metal: um oráculo de build byte-idêntico é o loop de feedback rápido definitivo antes de mexer em código de 30 anos.
- **[confirms] anthropic-parallel-c-compiler** (gcc-oracle-and-agent-roles): Confirma a mesma descoberta central do ART-01 em um domínio totalmente diferente: um oráculo externo independente e exato (aqui binários de 1993 + vasm/FS-UAE, lá o GCC) multiplica a confiabilidade do agente.

---

## 3. Arqueologia Binária Guiada por Código, Oráculos de Diff de Pixel e Embutimento Duplo

- **Seção original:** The formats (all subsections) & Step three: the old game inside the new one
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/amiga-68000-assembly-to-godot#code-first-binary-archaeology-and-pixel-verification

> **Em linguagem simples:** Em vez de encarar hex dumps ou confiar em memórias humanas de 33 anos, o agente trabalhou de trás para frente a partir das rotinas leitoras em 68000, checou cada fase extraída pixel por pixel até zerar as diferenças, escalou ambiguidades equivalentes em bytes ao autor e embutiu o jogo decodificado de 1993 no lançamento moderno em Godot em menos de duas horas.

### Teoria Completa e Raciocínio

Cada formato binário sem documentação em Babylonian Twins foi quebrado com um único método consistente: abandonar palpites e rastrear de trás para frente a partir do código assembly que lê os bytes (só o carregador de fases tem 1.652 linhas de 68000 sem comentários). Para os mapas de fase — arrays sem cabeçalho nem dimensões dentro de blocos comprimidos referenciando 256 tiles de 16×16 pixels — o agente leu a rotina de desenho, deduziu largura e altura por constantes em outro ponto do fonte e extraiu as cinco fases limpas na primeira tentativa. Em seguida, re-renderizou cada fase a partir dos dados extraídos e comparou pixel a pixel com capturas completas que Shihab fizera em 2020. O diff de pixel recusou ficar verde, marcando em branco cada pixel divergente (`sky-diff-level2.png`): o céu inteiro (índice de cor 31 transparente no atlas enquanto o copper repintava scanlines a partir de uma tabela `backgndcol` de 24 palavras `$09FF`..`$0CDF`) e o ciclo animado de cor da água. A olho nu, a primeira versão só parecia vagamente 'chapada'; o oráculo de pixel apontou exatamente os dois efeitos de copper ausentes e levou as cinco fases completas a **zero pixels diferentes** (só a Fase 1 tem 600 tiles, 9.600 pixels de largura).

Cruzar múltiplos consumidores da mesma estrutura revelou toda a camada invisível de jogabilidade. Cada célula de mapa de 16 bits documenta três campos (o post não especifica o bit 9): bits 15..10 guardam a propriedade física invisível de 6 bits (`0..63`), o bit 8 (1 bit) escolhe entre os dois bancos de tiles e os bits 7..0 (8 bits) indexam qual das 256 imagens de tile 16×16 desenhar. Enquanto o loop de desenho mascara o byte baixo, a rotina de colisão mascara os 6 bits altos (`and.w #$fc00,d6`, `lsr.w #2,d6`, `lsr.w #8,d6`) e despacha cada código documentado (outros códigos em `0..63` não são listados no post): `1` = chão sólido, `2` e `3` = escalável (tratado por `cbCheck`), `10..13` = causa dano com quatro códigos direcionais de recuo (tratado por `Checkrmh`, passando os casos de dano ao rótulo `rmhEnjury` — grafia de 1993 de Shihab para 'injury'), `14` = mata instantaneamente e `63` = porta. Para confirmar como essas flags eram pintadas, o agente chegou a montar o editor de mapas `MEDITOR.S` de 1.254 linhas de 1993 (escrito em quatro dias, 5 a 8 de fevereiro de 1993, cocriado com o sócio Udai na Mesopotamia Software, com bitmap de painel de 1994), carregou a Fase 2 nos endereços de RAM esperados e deu boot no emulador em 2026 com `CURRENT FLAG 0001` ativo. Da mesma forma, inimigos ficam fora do mapa em tabelas de objetos por tela de `25×20` tiles com três sentinelas: `$1111` indica tela vazia ou fim de tela, `$2222` marca objeto morto (não desenhar, avançar ao próximo) e qualquer outro valor (como `$3333`) marca objeto vivo. Cada entrada viva segue uma ordem fixa de palavras seguida por parâmetros específicos da rotina: marcador sentinela, `frame`, coordenadas `x` e `y` locais na tela (ex.: `Scr0: dc.w $3333,50,23,17`), rotina de comportamento codificada como offset a partir de um rótulo base (`hiddenwallR-lrb` para a parede que desmorona, `SahamR-grb` para o lançador de flechas, `GreatTR-LRb`, `GkeyT-GTT`) e palavras de parâmetro cujo sentido só aquela rotina entende; o agente decodificou os campos rastreando o laço que percorre a tabela a cada quadro e validou todos os objetos das cinco fases em coordenadas de mundo contra os mapas renderizados.

A forense guiada por código venceu repetidamente a memória humana e até recuperou história perdida. Primeiro, a maioria dos arquivos de dados de 1993 embaralha seus cabeçalhos de 16 bytes usando uma chave guardada dentro do próprio arquivo para barrar editores de disco; ao notar que o carregador de varejo `GAME.S` não tinha nenhuma etapa de desembaralhamento, o agente deduziu que `GAME.S` era um arquivo mais antigo escrito antes de o embaralhamento existir e usou um mapa de setores dentro dele para recuperar o conjunto perdido de dois disquetes de varejo. Segundo, por 33 anos Shihab jurou que as portas ficavam pintadas no mapa de tiles; o agente reconciliou a contradição entre vãos vazios de céu no mapa e a lógica de porta no código, provando que portas são carimbadas em tempo de execução por registros de objeto de 18 bytes como colunas de 1×4 tiles (`$528/$53C/$550/$564` fechada sólida vs. `$129/$13D/$151/$165` aberta atravessável, exatamente uma coluna à direita na folha). Terceiro, ao decodificar folhas de sprite planares do Amiga (cinco bitplanes de 1 bit separados em faixas plane-major mais máscara de transparência), bateu em uma ambiguidade matemática real: um buffer `frames * width * height * 2 * 5` encaixa tanto quadros de largura dupla quanto duas fileiras empilhadas (uma por direção, desenhadas quadro a quadro sem espelhamento) byte por byte. Em vez de chutar em silêncio, o agente sinalizou a ambiguidade e perguntou a Shihab, que confirmou serem duas fileiras empilhadas por direção (sua escolha em 1993).

Com todos os formatos verificados, o Passo 3 — embutir a reconstrução de 1993 dentro do jogo moderno em Godot — levou uma única noite (`21:58` às `23:43`, menos de duas horas contra a semana que Shihab imaginava antes de cortar o recurso). O jogo retrô roda como convidado isolado com namespace e scene host próprios, trocando o clock de física da engine para 50 Hz na entrada e de volta para 60 Hz na saída. Vale destacar que o download final contém zero código de Amiga: scripts Python decodificaram uma única vez offline na máquina de Shihab todos os blocos compactados, gráficos planares e músicas para PNG, WAV e JSON comuns, enquanto todo o comportamento foi reescrito em GDScript.

### Princípio e Regra

- **Decodifique pelo Código Leitor, Valide com Oráculos Visuais e Escale Empates:** Derive schemas legados sem documentação rastreando todos os caminhos de código que os leem, valide a extração com diffs de tolerância zero contra capturas históricas e obrigue agentes a perguntar a humanos sempre que múltiplas interpretações satisfaçam cada byte igualmente. *(Lembranças humanas decaem ao longo de décadas e os olhos relevam omissões sutis como imagens 'chapadas', enquanto o rastreio do código leitor mais diffs pixel-exatos expõem mecanismos ocultos em runtime (como gradientes do copper e portas carimbadas em execução) e a escalação de empates evita palpites estruturais silenciosos.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Carregador de fases tem 1.652 linhas de 68000 sem comentários; 256 tiles de 16×16 pixels por fase; mapas comprimidos sem cabeçalho extraídos na primeira passagem nas 5 fases; comparação pixel a pixel vs. capturas de 2020 chegou a 0 pixels diferentes nas 5 fases (Fase 1 = 600 tiles / 9.600px de largura) após incluir gradiente de céu e ciclo de cor da água do copper.
- Célula de mapa de 16 bits (bit 9 não mencionado no post): bits 15..10 = propriedade de 6 bits (0..63, máscara `$fc00` + `lsr #2` + `lsr #8`), bit 8 = seletor de banco de tiles, bits 7..0 = índice do tile (256 imagens 16×16); valores documentados: `1` sólido, `2`/`3` escalável (`cbCheck`), `10..13` dano direcional (`Checkrmh` -> `rmhEnjury`), `14` morte instantânea, `63` porta.
- `MEDITOR.S` (1.254 linhas, escrito em 5–8 fev 1993, cocriado com Udai na Mesopotamia Software, bitmap de painel de 1994) montado e inicializado em emulador em 2026 editando a Fase 2 com `CURRENT FLAG 0001`.
- Tabelas de objetos: por tela de `25×20` tiles, sentinelas `$1111` (vazio/fim de tela), `$2222` (morto/não desenhar), qualquer outro valor como `$3333` (vivo), seguido por `frame`, `x` e `y` locais na tela, offset de rotina a partir de rótulo base (`hiddenwallR-lrb` parede que desmorona, `SahamR-grb` lançador de flechas, `GreatTR-LRb`, `GkeyT-GTT`) e palavras de parâmetro específicas da rotina.
- `GAME.S` sem desembaralhamento de cabeçalho de 16 bytes (outros arquivos embaralham com chave guardada no próprio arquivo) -> deduzido como arquivo mais antigo escrito antes do embaralhamento -> mapa de setores recuperou conjunto perdido de 2 disquetes de varejo.
- Portas não estão nos mapas de tiles (contrariando 33 anos de memória do autor; mapas têm vãos vazios de céu): registros em runtime de 18 bytes carimbam colunas 1×4 (`$528/$53C/$550/$564` fechada vs `$129/$13D/$151/$165` aberta, uma coluna à direita na folha).
- Céu do copper: índice de cor 31 transparente, tabela `backgndcol` de 24 palavras (`$09FF`..`$0CDF`); `sky-diff-level2.png` ficou branco até céu e ciclo da água serem implementados.
- Sprites planares (5 bitplanes de 1 bit + máscara): `frames * width * height * 2 * 5` ambíguo entre largura dupla e duas fileiras empilhadas por direção (desenhadas quadro a quadro, sem espelhamento) -> agente sinalizou e perguntou; autor confirmou duas fileiras empilhadas por direção.
- Passo 3 levou 21:58–23:43 (namespace/scene host convidado isolado, troca 50 Hz <-> 60 Hz); scripts Python offline decodificaram assets uma vez para PNG/WAV/JSON para o jogo publicado ter zero código de Amiga.

**O que inferimos para engenharia:**
- Separar a extração offline única de assets (binário legado -> PNG/WAV/JSON padrão) da lógica de execução da engine elimina overhead de emulação, emaranhamento de ROMs/licenças e riscos de portabilidade multiplataforma no produto final.
- Recompilar ferramentas legadas de autoria (como o `MEDITOR.S`) em emulador é uma técnica subestimada de validação: permite inspecionar metadados antigos pela lente visual exata usada originalmente para criá-los.

*O pipeline de decodificação guiada por código + verificação por diff de pixel abaixo é um blueprint original ilustrando como impor divergência zero de pixels e escalação explícita de ambiguidades ao extrair formatos binários legados.*

### Exemplo Prático (Exemplo Criado para Ensino): Pipeline de Extração Binária com Diff Zero e Barreira de Ambiguidade

- **Cenário:** Um agente está escrevendo extratores em Python para arquivos legados sem documentação de mapas, paletas e sprites para convertê-los uma vez em assets portáteis PNG e JSON.
- **Implementação:** Decodifique cada campo estritamente a partir de rotinas leitoras cruzadas, renderize a saída extraída, compare pixel por pixel contra capturas de referência (emitindo máscara de alto contraste em qualquer delta não nulo) e pare com uma pergunta estruturada se duas hipóteses estruturais baterem exatamente no número de bytes.

```text
def verify_extracted_level(extracted_png, reference_capture_png, diff_out_png):
    diff_mask = compute_pixel_diff_mask(extracted_png, reference_capture_png)
    diff_pixels = count_nonzero(diff_mask)
    if diff_pixels > 0:
        save_binary_mask(diff_mask, diff_out_png)  # white = mismatch, black = match
        raise AssertionError(
            f'Pixel oracle failed: {diff_pixels} differing pixels -> inspect {diff_out_png}'
        )

def assert_unambiguous_layout(byte_len, candidate_shapes):
    valid = [s for s in candidate_shapes if s.byte_size() == byte_len]
    if len(valid) > 1:
        raise HumanClarificationRequired(
            f'Byte-equivalent ambiguity ({byte_len}B): {valid}. Escalating to human.'
        )
```

- **Resultado:** Subsistemas visuais ausentes (como gradientes do copper e ciclos de água) não passam como 'perto o bastante', enquanto empates de layout equivalentes em bytes (como sprites de largura dupla vs. duas fileiras) são resolvidos em segundos por um dono do domínio.

### Como Aplicar Passo a Passo

1. Aponte o agente para toda rotina que lê uma estrutura legada (tanto consumidores de renderização/saída quanto de física/regras de negócio) antes de inspecionar hex dumps brutos.
2. Escreva decodificadores offline independentes em Python/script que transformem binários proprietários legados em formatos portáteis padrão (PNG, WAV, JSON) uma única vez.
3. Compare saídas re-renderizadas pixel a pixel (ou registro a registro) contra capturas históricas e trate qualquer diff diferente de zero como subsistema não recuperado até zerar.
4. Instrua o agente explicitamente: sempre que duas leituras estruturais baterem igualmente no tamanho em bytes e checksum, pare e escale para o humano em vez de escolher arbitrariamente.

- **Onde usar:** Engenharia reversa de formatos proprietários, migrações de dados de jogos/CAD/industriais, desempacotamento de registros de mainframe e embutimento de modos legados em apps modernos.
- **Quando evitar:** Formatos abertos bem documentados com parsers oficiais, ou redesigns com perda nos quais fidelidade em pixels/bits aos artefatos históricos é explicitamente indesejada.
- **Verificação:** Verifique zero pixels (ou registros) diferentes em cada artefato extraído contra capturas de referência, confirme que entidades injetadas em runtime (como portas) batem com dumps de estado e valide que o produto publicado tem zero código binário legado.

### Trade-Offs

- **Decodificação offline única para PNG/WAV/JSON vs. embutir um emulador ou decodificador binário em runtime?** A decodificação offline exige reescrever o comportamento na linguagem da engine alvo (arriscando bugs sutis de lógica), mas gera builds nativos multiplataforma (iOS, Android, Steam), depuração limpa e zero bagagem de emulador/ROM.
- **Exigir diff zero de pixels vs. aceitar 'parece bom a olho nu'?** O diff zero de pixels atrasa a aprovação inicial ao expor omissões visuais sutis (como gradientes de céu e ciclos de água ausentes), mas elimina regressões atmosféricas silenciosas que humanos sentem como algo 'chapado' sem saber explicar.

### Erros Comuns e Anti-Padrões

- Confiar no modelo mental de décadas atrás do autor original ('as portas com certeza estão no mapa de tiles') acima de evidências contraditórias no código de runtime.
- Permitir que um agente chute em silêncio diante de uma ambiguidade equivalente em bytes (`2 * largura` vs. `2 fileiras empilhadas`), espalhando erros estruturais por todos os assets seguintes.

### Conexões no Cérebro

- **[updates] legacy-code** (understanding-unfamiliar-code): Atualiza as técnicas de leitura de código de Feathers com arqueologia binária guiada por LLM: cruzar todos os consumidores de uma palavra empacotada (`célula de mapa de 16 bits`) recupera semântica sem documentação melhor que a memória humana.
- **[confirms] arch-hard-parts** (architectural-modularity): Confirma que isolar um subsistema legado atrás de um namespace limpo, scene host e fronteira de troca de clock permite que duas arquiteturas incompatíveis coexistam com segurança no mesmo entregável.

---

## 4. Bugs Semânticos Silenciosos em Ports, Invariantes Ocultos e Histórico Tácito de Hardware

- **Seção original:** Where it was wrong & The trampoline bug
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/amiga-68000-assembly-to-godot#semantic-bugs-hidden-invariants-and-tacit-physics

> **Em linguagem simples:** Como a IA avançava mais rápido do que o autor conseguia ler, ports aparentemente perfeitos escondiam seis classes de bugs sutis — de um guarda empurrando através de 13 tiles de rocha sólida e uma feature de troca de gêmeos corrompendo o mapa, até um trampolim alto demais não pela física, mas por uma gambiarra não documentada de input no tvOS de uma década atrás.

### Teoria Completa e Raciocínio

Os bugs mais perigosos em ports assistidos por IA não são erros de sintaxe nem crashes — são traduções semanticamente válidas que deixam cair um limite de intervalo, invertem uma ordem de atualização ou violam um invariante implícito, passando semanas despercebidas até um humano jogar exatamente aquele trecho. O exemplo emblemático na Fase 2 foi o bug do guarda fantasma (`guard-bug-level2.png`): andando por um corredor inferior (`y=103..108`, cachoeira à esquerda, pilar de pedra à frente) sem nenhum inimigo na tela, o jogador sofria golpes misteriosos de um soldado com lança (`48×64px`) parado 13 tiles acima em `(155, 90)` através de rocha sólida. No assembly 68000 original, o alcance vertical do empurrão era cercado dos DOIS lados (`sub.w d1,d4`; `cmp.w #4,d4 / bpl Sg.Far` para 4+ linhas abaixo, E `cmp.w #-2,d4 / bmi SG.far` para muito acima). O port manteve o limite inferior e derrubou o superior, transformando uma checagem de 3 linhas em um raio vertical infinito por toda a coluna do mapa.

Quatro erros menores de tradução semântica seguiram o mesmo padrão de parecer código limpo enquanto quebravam o jogo: (1) renderizar 'fielmente' uma segunda camada oculta de tiles escancarou todas as passagens secretas e paredes falsas desde o início, pois o original nunca a renderiza até uma porta abrir ou parede desmoronar; (2) atualizar inimigos *antes* dos jogadores em vez de *depois* fez o pulo no trampolim contar duas vezes, lançando o jogador vinte tiles no ar; (3) interpretar o requisito de porta `"p1,p2,p3,p4"` (as quatro palmeiras) como o nome literal de uma única chave impediu a saída do tutorial de abrir; e (4) calcular comprimentos de loop de áudio como estéreo quando os efeitos eram mono cortava cada som pela metade e o reiniciava.

A falha mais cara veio de um pedido aparentemente inofensivo de modernização do próprio Shihab: 'deixe os gêmeos trocarem de lugar a qualquer distância' no build de 1993. O agente obedeceu e removeu a checagem de proximidade — e as estátuas imediatamente começaram a corromper a fase. Voltando à rotina 68000, descobriu-se um invariante arquitetural oculto clássico: aquela checagem nunca foi uma regra de distância de gameplay. Por limitações do hardware de 1993, o gêmeo inativo é fisicamente carimbado dentro do próprio mapa de tiles como estátua, de modo que duas estátuas sobrepostas devoram os tiles uma da outra. A guarda voltou, e Shihab cancelou o recurso no build de 1993 — observando com franqueza que cometera exatamente o mesmo tipo de erro à mão em 2010, só que lentamente ao longo de meses.

Por fim, 'O bug do trampolim' expôs o limite mais duro de portar olhando apenas código-fonte: o histórico tácito de plataforma. Shihab relatou simplesmente: `'O trampolim parece alto demais.'` A matemática batia — uma simulação de 20 linhas do integrador original previa `19,1` tiles, e o build em Godot media `19,5` tiles. A causa raiz era semântica de input: o build de 2010 era orientado a eventos e, por causa de uma gambiarra lançada anos atrás para uma peculiaridade do `tvOS`, manter o botão de pulo pressionado era lido como solto até o jogador apertar de novo fisicamente. O Godot faz *polling* contínuo de input, mantendo o botão segurado. Reproduzir aquele acidente histórico é o que fazia o salto alto exigir um novo toque bem cronometrado no celular — e o que as mãos de Shihab esperavam. Nada no código de 2010 registra isso, porque do ponto de vista do código nada incomum acontece; era preciso ter estado lá, segurando o celular, contornando um bug de uma televisão.

### Princípio e Regra

- **Audite Seis Riscos Silenciosos de Port Antes de Confiar em Builds Verdes:** Trate toda tradução legado-para-moderno como suspeita em seis linhas de falha frequentes — cercas de intervalo de dois lados, camadas ocultas/condicionais, ordem de atualização de entidades, parsing de delimitadores/formatos, invariantes implícitos atrás de guardas 'arbitrárias' e semântica de input evento-vs-polling. *(Como LLMs traduzem rápido e produzem código plausível que compila sem erros, essas seis classes de bug sobrevivem a checagens unitárias e só emergem via auditoria sistemática de invariantes e testes humanos de domínio.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Bug do guarda na Fase 2 (`guard-bug-level2.png`): soldado com lança (48×64px) em `(155, 90)` acertava o jogador 13 tiles abaixo (`y=103..108`) através de rocha sólida; o código 68000 checava tanto `cmp.w #4,d4` (`bpl Sg.Far`) quanto `cmp.w #-2,d4` (`bmi SG.far`), mas o port derrubou o limite superior.
- Quatro bugs menores: (1) renderizar a 2ª camada oculta de tiles expôs passagens secretas; (2) mover inimigos antes dos jogadores contou pulos de trampolim duas vezes (20 tiles); (3) `"p1,p2,p3,p4"` lido como chave única travou a saída do tutorial; (4) comprimento de loop estéreo em SFX mono cortava os sons pela metade.
- Remover a checagem de proximidade na troca de gêmeos corrompeu estátuas porque o gêmeo inativo é carimbado no mapa como estátua; duas estátuas sobrepostas devoram os tiles uma da outra -> guarda restaurada, recurso cancelado no build de 1993.
- Bug do trampolim: simulação do integrador previu `19,1` tiles, build mediu `19,5` tiles; causa real era o input orientado a eventos de 2010 com gambiarra não registrada de `tvOS` (botão segurado lido como solto até novo clique) vs. polling contínuo do Godot.

**O que inferimos para engenharia:**
- Antes de remover QUALQUER guarda legada (como limite de distância ou rate limit) durante uma modernização, obrigue o agente a provar quais mutações de estado ocorrem quando a guarda é contornada — a Cerca de Chesterton vale dez vezes mais em sistemas legados com restrição de memória.
- Quando simulações físicas ou numéricas batem mas testadores humanos ainda dizem 'parece errado', suspeite imediatamente das camadas de fronteira fora da equação central: polling vs. disparo por borda no input, ordem de execução de quadros ou buffering de eventos da plataforma.

*O checklist de auditoria de 6 riscos de port abaixo é um template original sintetizado diretamente das seis classes de defeito descobertas por Shihab.*

### Exemplo Prático (Exemplo Criado para Ensino): Auditoria Semântica de Port em Seis Eixos (Cerca de Chesterton + Fronteiras)

- **Cenário:** Um agente de código termina de traduzir um módulo legado de entidades/interações e todos os builds passam, mas você quer pegar bugs semânticos silenciosos antes que semanas de testes se passem.
- **Implementação:** Execute uma auditoria diferencial focada checando cada ramo traduzido contra as 6 classes de falha: limites bilaterais, visibilidade de camadas, ordem de atualização por tick, parsers de strings compostas, metadados de canais de mídia e semântica de input borda-vs-nível.

```text
PORTING SEMANTIC AUDIT (REQUIRE EVIDENCE FOR EACH):
[1] Dual-Sided Bounds   : Verify BOTH min and max fences on every range check
    e.g., `d4 >= -2 and d4 < 4` (never drop upper/lower branch of signed diff)
[2] Tick Update Order   : Match exact entity order (e.g., Player -> Trampoline -> Enemy)
[3] Conditional Layers  : Confirm hidden/mask layers stay unrendered unless unlocked
[4] Composite Parsing   : Test multi-token strings (`"p1,p2,p3,p4"` -> set of 4 keys)
[5] Media Channel Math  : Verify mono vs. stereo sample stride & loop length
[6] Chesterton's Fence  : Before deleting any legacy guard (e.g., swap proximity),
    trace ALL map/memory writes to prove no structural invariant depends on it
[7] Input Semantics     : Distinguish edge-triggered events (just_pressed) vs. polled holds
```

- **Resultado:** Captura bugs comportamentais silenciosos durante a revisão de PR em vez de semanas depois nos testes, e preserva invariantes estruturais ocultos antes que ajustes 'rápidos' corrompam o estado.

### Como Aplicar Passo a Passo

1. Audite cada comparação traduzida de distância com sinal ou intervalo procurando limites superior/inferior omitidos (`min <= d < max`) e adicione testes cobrindo coordenadas muito acima e muito abaixo.
2. Documente e teste a ordem exata de execução por tick entre subsistemas (jogadores, gatilhos, inimigos) em vez de deixar a ordem da árvore de cena decidir a sequência.
3. Antes de remover qualquer guarda ou restrição legada para uma nova feature, rastreie toda escrita em estado compartilhado (tiles de mapa, buffers de memória, linhas de banco) para revelar invariantes ocultos.
4. Quando métricas físicas passam mas usuários relatam 'sensação errada', inspecione a semântica de input (disparo por borda `just_pressed` vs. polling contínuo `is_pressed`) e entreviste veteranos do domínio sobre gambiarras não documentadas de plataforma.

- **Onde usar:** Revisões de código de lógica legada traduzida por IA, migrações de engine, reescritas de input multiplataforma e adição de recursos sobre arquiteturas legadas.
- **Quando evitar:** Reescritas do zero nas quais a paridade comportamental com casos de borda legados é explicitamente abandonada em favor de uma especificação nova.
- **Verificação:** Confirme que existem testes para os dois lados de cada cerca de intervalo, asserções explícitas de ordem de tick passam, entradas delimitadas são fatiadas corretamente e o comportamento de segurar vs. pressionar de novo bate com a plataforma legada.

### Trade-Offs

- **Reproduzir uma peculiaridade histórica acidental (botão segurado no tvOS) vs. usar polling moderno padrão?** Reproduzir a peculiaridade parece 'estranho' para quem lê só o código, mas preservá-la restaura exatamente o ritmo e a memória tátil que jogadores antigos esperam do jogo original.
- **Manter a guarda legada e cortar um recurso moderno de QoL vs. rearquitetar a representação de estado?** Cancelar a troca livre de gêmeos no modo de 1993 protegeu imediatamente a integridade dos tiles do mapa sem reescrever como estátuas são armazenadas, deixando melhorias livres apenas para a engine moderna.

### Erros Comuns e Anti-Padrões

- Assumir que, como a simulação numérica de física bateu (`19,1` vs `19,5` tiles), o relato humano de 'parece alto demais' deve ser impressão equivocada.
- Apagar uma restrição legada 'incômoda' (como proximidade de troca) sem verificar se a representação de estado da época de hardware depende dela para segurança de memória/tiles.

### Conexões no Cérebro

- **[confirms] legacy-code** (reasoning-about-effects): Ilustra diretamente o Effect Sketching de Feathers: remover a guarda de proximidade gerou corrupção não óbvia porque o gêmeo inativo altera o array compartilhado de tiles do mapa.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirma que bugs lógicos silenciosos (limites superiores omitidos, descasamento mono/estéreo, parsing de chave única) exigem asserções explícitas e testes de fronteira em vez de confiar em compilação limpa.

---

## 5. Automação Determinística de Release, Mineração de Reviews e Barreiras Humanas

- **Seção original:** Then it shipped it & The original, released
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/amiga-68000-assembly-to-godot#release-automation-review-mining-and-human-gates

> **Em linguagem simples:** Além do port de código, o agente automatizou a parte mais pesada da publicação em múltiplas lojas — renderizando capturas localizadas a partir do próprio jogo com fontes reais, preenchendo formulários do Steamworks pelo navegador enquanto deixava login e cliques de publicação estritamente para o humano, e minerando 15 anos de reviews na Google Play até encontrar um bug de 15 anos em um comentário de uma estrela cheio de erros de digitação.

### Teoria Completa e Raciocínio

Publicar um jogo multiplataforma na Apple App Store, Google Play e Steam consome noites inteiras: capturas em cinco tamanhos de pixel em onze idiomas, vídeo de prévia, textos localizados de loja e ícones em seis formatos para três plataformas que discordam em tudo. O agente automatizou isso de ponta a ponta com uma regra de engenharia rígida: **a IA nunca renderiza texto em uma imagem de loja**. Em vez disso, o pipeline abre o jogo real nas dimensões exatas de cada loja e idioma alvo, leva o personagem a um ponto escolhido, captura o quadro real e compõe a faixa de legenda usando o renderizador de fontes real e as strings traduzidas reais do jogo. Mesmo pipelines determinísticos falham em casos de borda — em uma execução, legendas em russo e coreano saíram como fileiras de caixas vazias (glifos ausentes na fonte), falha que Shihab pegou ao inspecionar visualmente a pasta de saída antes do upload.

Para submissão nas lojas, o fluxo adaptou-se pragmaticamente à superfície de integração de cada plataforma mantendo uma barreira inegociável de segurança e negócio. Apple App Store e Google Play oferecem APIs apropriadas, que o agente utilizou; já o Steamworks possui muito mais campos e nenhuma API para atualizar metadados, então o agente operou o navegador para preencher campos da página, conquistas, checklist da demo e uploads de arte. Em todas as lojas, Shihab impôs uma barreira clara com humano no loop: o humano faz o login e clica pessoalmente em qualquer botão que submete, publica, define preço ou lança. O agente cuida do preenchimento repetitivo; o humano responde por toda transição externa irreversível.

Uma das automações de maior retorno foi a mineração histórica de reviews de usuários. Como a API oficial da Google Play devolve apenas os últimos sete dias — inútil para um jogo com quinze anos de histórico — o agente coletou o restante idioma por idioma com um scraper público, filtrou todos os comentários para separar defeitos reais de ruído e apresentou a lista curada para aprovação de Shihab. No meio da pilha havia uma avaliação de uma estrela cheia de erros de digitação que a maioria ignoraria: `'cant get through door on level one. opens but level dowsnt end'`. Lida literalmente, revelou um defeito devastador de UX de 15 anos que escapou ao autor, testadores e duas reconstruções: abrir a saída e atravessá-la são duas ações distintas, e o aviso traduzido em 11 idiomas só estava presente em 2 das 18 fases — faltando justamente na última fase gratuita, fazendo jogadores prestes a decidir pela compra concluírem que o jogo estava quebrado. A correção saiu na versão 2.0.3 nas duas lojas mobile.

Shihab encerra o artigo dando um exemplo de transparência epistêmica para engenharia e escrita técnica assistidas por IA. Após 33 anos, a imagem de disquete ADF original de 1993 está gratuita no itch.io (jogável no FS-UAE, WinUAE ou hardware real), enquanto a Definitive Edition está no iOS/Android com demo no Steam e lançamento completo para Windows/Mac/Linux trazendo o jogo de 1993 dentro. Assim como o Claude Fable 5 no Claude Code executou o port sob sua direção, também escreveu o primeiro rascunho do post a partir de suas notas e dos dois repositórios antes de ele passar uma semana editando linha por linha. Confirmando que códigos, timestamps e capturas são reais, ele aponta abertamente a única afirmação que nunca verificou pessoalmente — a explicação dos 108 bytes de snapshot pós-execução — lembrando que responsabilidade humana exige explicitar incertezas em vez de polir narrativas de IA em falsa certeza.

### Princípio e Regra

- **Automatize a Preparação Determinística; Mantenha Humanos em Gates Irreversíveis e Sanidade Visual:** Gere artefatos localizados de release de forma determinística com fontes e strings reais da aplicação, inspecione visualmente os arquivos gerados antes do upload, use automação de navegador apenas onde faltam APIs e reserve estritamente login, preço, submissão e publicação para humanos. *(Separar preparação repetível de ações externas de alto impacto libera enorme alavancagem operacional sem arriscar idiomas quebrados, vazamento de credenciais ou lançamentos públicos acidentais.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Assets de release automatizados: capturas em 5 tamanhos de pixel em 11 idiomas, vídeo de prévia, texto de loja, ícones em 6 formatos em 3 lojas (App Store, Google Play, Steam).
- Regra: IA nunca renderiza texto em imagens de loja; jogo real roda no tamanho/idioma alvo, leva personagem ao ponto, captura a tela e aplica faixa de legenda com fontes e traduções reais. Pegou caixas vazias de glifos ausentes em russo e coreano na pasta de saída antes do upload.
- Usou APIs oficiais no iOS/Android; operou o navegador no Steamworks (muitos campos, sem API de metadados: página da loja, conquistas, checklist de demo, upload de artes). Humano faz login e clica em tudo que submete, publica, precifica ou lança.
- API oficial da Google Play só devolve os últimos 7 dias -> agente raspou 15 anos de reviews por idioma e extraiu relatos reais de defeitos para aprovação humana.
- Review de 1 estrela com erros de digitação (`'cant get through door on level one. opens but level dowsnt end'`) revelou bug de 15 anos: abrir e entrar são ações separadas, aviso em 11 idiomas presente em apenas 2 de 18 fases, ausente na última fase gratuita; corrigido na v2.0.3.
- ADF original de 1993 gratuito no itch.io (FS-UAE, WinUAE, hardware real); Definitive Edition no iOS/Android + Steam (Win/Mac/Linux). Post rascunhado pelo Claude Fable 5 a partir de notas/repos e editado linha por linha pelo autor por uma semana; afirmação dos 108 bytes explicitamente marcada como não verificada.

**O que inferimos para engenharia:**
- Adicionar uma checagem automática de cobertura de glifos (verificando se cada caractere de cada string localizada existe na fonte TTF/OTF alvo antes de compor a imagem) evita automaticamente a falha de caixas vazias em russo/coreano.
- A triagem por LLM sobre tickets históricos ruidosos ou reviews de 1 estrela é um detector de pontos cegos de altíssimo retorno, pois LLMs leem além de erros ortográficos e tom emocional para expor defeitos literais que humanos costumam pular.

*O pipeline determinístico de release e verificação de glifos abaixo é um blueprint original codificando a regra de captura em engine real, divisão API-vs-navegador e barreira humana de Shihab.*

### Exemplo Prático (Exemplo Criado para Ensino): Pipeline Determinístico de Loja Localizada com Gate de Glifos e Barreira Humana

- **Cenário:** Você precisa publicar capturas localizadas em 5 resoluções e 11 idiomas na App Store, Google Play e Steam sem texto distorcido por IA, glifos cirílicos/CJK ausentes ou publicações acidentais.
- **Implementação:** Verifique primeiro a cobertura de glifos da fonte em todos os idiomas, capture telas do app real usando CLI `--level`/`--pose`/`--screenshot`, componha legendas com fontes reais, prepare uploads via APIs (ou preenchimento no navegador em rascunho) e pause para login e aprovação final do humano.

```text
# 1. Fail fast on missing glyphs (catches Russian/Korean tofu boxes before rendering)
python3 tools/check_font_glyphs.py --strings i18n/*.json --fonts assets/fonts/

# 2. Deterministic real-engine screenshot matrix (5 sizes x 11 locales)
for locale in en pt fr de es it ru ko ja zh ar; do
  for size in 1290x2796 2048x2732 1920x1080 1280x720 1080x1920; do
    ./game --headless --locale="$locale" --resolution="$size" \
      --level=palace_gate --pose="twins:hero_shot" --screenshot="out/${locale}_${size}.png"
    python3 tools/composite_real_font_caption.py "out/${locale}_${size}.png" "$locale"
  done
done

# 3. Upload drafts only -> HARD HUMAN GATE
# iOS/Android: official store APIs (draft track only)
# Steamworks : browser form-fill after human login
# FORBIDDEN FOR AGENT: login, submit-for-review, set-price, publish/release
```

- **Resultado:** Elimina noites inteiras de trabalho manual com capturas e metadados garantindo tipografia localizada nítida e risco zero de lançamentos não autorizados nas lojas.

### Como Aplicar Passo a Passo

1. Gere visuais de loja estritamente executando a aplicação real via flags CLI determinísticas e compondo legendas com fontes reais do app — nunca use modelos generativos de imagem para texto de UI/loja.
2. Adicione um validador automático de cobertura de glifos para todos os alfabetos alvo (latino, cirílico, coreano, CJK, árabe) mais uma conferência visual humana obrigatória na pasta de saída.
3. Use APIs oficiais sempre que existirem (App Store Connect, Google Play Developer API) e limite automação de navegador ao preenchimento de rascunhos em painéis sem API (como Steamworks), mantendo login e cliques de Submeter/Precificar/Publicar exclusivamente humanos.
4. Execute triagem periódica por LLM sobre o histórico completo de reviews de clientes (além de janelas curtas de API) e leia reclamações de 1 estrela mal escritas literalmente antes de aprovar correções.

- **Onde usar:** Releases multiplataforma em lojas mobile/desktop/jogos, pipelines de assets localizados de marketing, fluxos administrativos via navegador sem API e triagem histórica de feedback de usuários.
- **Quando evitar:** Gatilhos de CI/CD totalmente autônomos onde conceder credenciais vivas de loja ou poder de publicação a um agente de IA violaria o menor privilégio e controles de auditoria.
- **Verificação:** Verifique zero glifos ausentes nos 11 idiomas, inspecione as capturas renderizadas na pasta de staging, confirme que o agente não possui credenciais de publicação/preço e garanta aprovação humana em cada defeito triado das reviews antes de lançar.

### Trade-Offs

- **Automação de navegador em painéis sem API (Steamworks) vs. preenchimento manual?** Automação de navegador é mais frágil que APIs REST quando a UI muda, mas combinar preenchimento pelo agente com login e cliques finais de Submeter/Publicar pelo humano economiza horas mantendo o raio de impacto perto de zero.
- **Raspagem de histórico completo de reviews + triagem por LLM vs. depender da API oficial de 7 dias?** Raspar reviews públicas antigas adiciona um pequeno script de coleta, mas revela bugs crônicos que matam conversão (como um aviso de saída ausente na última fase gratuita) invisíveis em uma janela móvel de 7 dias.

### Erros Comuns e Anti-Padrões

- Deixar IA generativa pintar texto localizado em capturas de loja em vez de renderizar fontes reais direto da aplicação.
- Dar a um agente que controla o navegador permissão irrestrita para fazer login, definir preços ou clicar em Publicar — ou publicar alegações forenses geradas por IA sem sinalizar o que não foi verificado por humanos.

### Conexões no Cérebro

- **[updates] ai-engineering** (ai-architecture-user-feedback): Mostra um padrão concreto de feedback loop em 2026: usar um LLM para minerar 15 anos de reviews ruidosas e mal escritas de 1 estrela e descobrir um defeito de alto impacto que escapou a todos os testes internos.
- **[confirms] pragmatic-programmer** (pragmatic-projects): Confirma a disciplina de automação de O Programador Pragmático: automatize pipelines determinísticos e repetíveis (capturas na engine real, uploads via API) preservando responsabilidade humana clara nos gates de release.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected: sky-diff-level2.png + Layered Oracle Flow) — Oráculos em Camadas de Port Legado e o Diff de Pixel da Fase 2 que Recusou Ficar Verde

- **O que mostra:** Verificação de verdade-base em dois estágios: primeiro reconstruindo os fontes de 1993 de forma byte-idêntica via `vasm` + `FS-UAE`, depois comparando os mapas extraídos pixel por pixel contra capturas de 2020 — onde a máscara inspecionada `sky-diff-level2.png` deixa cada plataforma, palmeira, corrente e rocha corretas em preto sólido enquanto expõe em branco brilhante todo o céu do copper ausente (índice de cor 31) e as colunas de água animada.
- **Como ler:** Leia de cima para baixo a cadeia de oráculos e observe a máscara de diff da Fase 2 à direita: pixels pretos (`#`) indicam acerto exato nos tiles 16×16 e terreno decodificados; áreas brancas (` `) marcam divergências de pixel que forçaram a recuperação do gradiente de céu `backgndcol` de 24 palavras e do ciclo de água até as 5 fases atingirem 0 pixels diferentes.
- **Insight central:** Os olhos humanos descartaram a primeira renderização da Fase 2 como apenas 'chapada'; somente um oráculo rigoroso de diff de pixel provou que dois efeitos inteiros do copper estavam faltando.

```text
1993 68000 Sources (26 files, 72,758 LOC)
  │  [1] Non-destructive ASM-One -> vasm preprocessor (5 dialect rules)
  ▼
Byte-Identical Binary Oracle (15 min) ──> Boots in FS-UAE
  │  [2] Decode formats from 1,652-LOC reader code -> Python PNG/JSON
  ▼
Pixel-by-Pixel Diff vs. 2020 Captures (sky-diff-level2.png):
+------------------------------------------------------------+
|   WHITE = MISMATCH (missing copper sky idx 31 + water)     |
|   #####        ########        ###   |  |  |  |   ######   |
|   ########  #################  ###  [palms/black] ######   |
|   ####   [WHITE WATERFALL]     ########################    |
|   #####      ##############         ########    ######     |
+------------------------------------------------------------+
  │  Fix: add 24-word backgndcol sky + water color cycle
  ▼
RESULT: 5 full-level images (Level 1 = 9,600px wide) -> 0 differing pixels
```

### Figure 2 (Inspected: guard-bug-level2.png) — O Bug do Guarda na Fase 2: Como Omitir Um Limite Enviou um Empurrão por 13 Tiles de Rocha

- **O que mostra:** Um corte vertical da Fase 2 ao lado da cachoeira: um guarda com lança (`48×64px`) fica dentro de uma caixa vermelha no tile `(155, 90)` em uma borda gramada perto de uma palmeira, separado por ~13 tiles de rocha sólida do corredor do jogador em `y=103..108` (caixa ciano junto a um pilar de pedra), ligado por uma coluna descendente de setas amarelas mostrando onde o empurrão portado atingia.
- **Como ler:** Compare a cerca bilateral em 68000 à direita (`-2 <= d4 < 4`, cobrindo apenas as 3 linhas da borda do guarda) contra a checagem unilateral portado que manteve um limite e omitiu o outro, deixando `d4` casar com toda a coluna abaixo.
- **Insight central:** Traduções sintaticamente limpas e sem crash de pares de desvios de baixo nível (`bpl` + `bmi`) facilmente perdem metade de uma cerca de intervalo — criando bugs fantasmas invisíveis até testes humanos.

```text
  WATERFALL  |    GRASS LEDGE + PALM TREE         68000 ORIGINAL FENCE:
  ~~~~~~~~~  |   +-----------------------+        sub.w  d1,d4
  ~~~~~~~~~  |   | GUARD stands (155,90) |        cmp.w  #4,d4
  ~~~~~~~~~  |   +-----------+-----------+        bpl    Sg.Far  ; >=4 below
  ~~~~~~~~~  |   [===========|===========]        cmp.w  #-2,d4
  ~~~~~~~~~  |   [ SOLID ROCK| (13 tiles)]        bmi    SG.far  ; <-2 above
  ~~~~~~~~~  |   [           v  BUG:     ]
  ~~~~~~~~~  |   [           v  shove    ]        PORTED BUG:
  ~~~~~~~~~  |   [           v  reached  ]        Kept lower bound,
  ~~~~~~~~~  |   [           v  down col ]        DROPPED upper bound!
  ~~~~~~~~~  |   +-----------v-----------+        -> 3-row shove became
  ~~~~~~~~~  |   | CORRIDOR (y103..108)  |           infinite downward ray
  ~~~~~~~~~  |   | player hurt! [pillar] |
  ~~~~~~~~~  |   +-----------------------+
```

## Camadas de Verificação em Ports Legados Assistidos por IA: O Que Cada Oráculo Pega vs. Perde

| Camada de Verificação | O Que Pega com Confiança | Pontos Cegos (O Que Perde) | Caso Concreto em Babylonian Twins |
| --- | --- | --- | --- |
| Oráculo de Build Byte-Idêntico (`vasm` + `FS-UAE`) | Desvios de opcode por dialeto, caminhos quebrados, deslocamentos de memória/seção | Explicações não verificadas de bytes residuais sujos; bugs na nova engine | Pegou deslocamento de 944 bytes por `ds.b 800` + `org` retrocedido quebrando copper list; hipótese dos 108 bytes ficou sem checagem |
| Oráculo de Diff Pixel a Pixel (`sky-diff-level2.png`) | Efeitos de renderização de hardware ausentes, erros de paleta, erros de índice no decodificador | Empates estruturais equivalentes em bytes (layout de sprites); comportamento dinâmico e game feel | Transformou visual 'chapado' em máscara branca exata pegando gradiente de céu e ciclo de água -> 0 diffs de pixel |
| Telemetria CLI Headless e Simulação (`--drive`, `--probe`) | Equações físicas, ápice de pulo, compilação de scripts, carregamento de fases, estado de gatilhos | Peculiaridades de input não documentadas; colisões não roteirizadas entre salas; qualidade estética | Confirmou integrador do trampolim (`19,1` vs `19,5` tiles) enquanto deixou passar completamente a gambiarra de input do `tvOS` |
| Playtesting Humano, Auditoria Visual e Reviews Históricas | Game feel, limites omitidos em corredores não roteirizados, caixas de fonte, peculiaridades tácitas e lacunas de UX de 15 anos | Vazão lenta; memória humana desgastada sobre formatos internos de 33 anos | Pegou bug do guarda na Fase 2, caixas vazias em russo/coreano, feel do trampolim (`tvOS`) e bug de 15 anos do prompt de saída (v2.0.3) |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] legacy-code#characterization-tests** (2026-09-01): Atualiza os testes de caracterização de Feathers para ports assistidos por IA em 2026: empilhar builds legados byte-idênticos (`vasm`), oráculos de diff zero de pixel e telemetria CLI `--drive`/`--probe` automatiza a caracterização em larga escala, mas acidentes não registrados de plataforma (gambiarra de botão segurado no `tvOS` de 2010) provam que o teste humano segue indispensável.
- **[UPDATES] legacy-code#understanding-unfamiliar-code** (2026-09-01): Demonstra que LLMs de fronteira com ferramentas de terminal conseguem decifrar 72.758 linhas de assembly 68000 sem documentação trabalhando de trás para frente a partir das rotinas leitoras — chegando a derrubar a crença equivocada de 33 anos do autor original de que as portas ficavam no mapa de tiles em vez de registros de objetos em runtime.
- **[CONFIRMS] philosophy-design#comments-describe-non-obvious** (2026-09-01): Confirma o princípio de Ousterhout em termos concretos de 2026: comentários inline de 15 anos explicando constantes de ajuste (`0.49`) e sondas assimétricas (`dim.x / 4`) serviram como única especificação executável no port com IA, enquanto invariantes não documentados (gêmeo inativo carimbado como estátua no mapa; gambiarra de input no `tvOS`) geraram os bugs mais caros.
- **[UPDATES] ai-engineering#rag-and-agents** (2026-09-01): Mostra agentes de código indo além de edições puras para loops operacionais completos: autoinstrumentando apps com flags CLI, operando assemblers/emuladores legados, renderizando assets localizados determinísticos e minerando 15 anos de reviews raspadas — destacando escalação humana obrigatória em ambiguidades equivalentes em bytes e ações irreversíveis de publicação.
