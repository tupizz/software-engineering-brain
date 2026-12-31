# ART-07 · Muitos PRs Aprovados no SWE-bench Não Seriam Mesclados na Main

> Como revisões cegas de mantenedores open-source em 296 PRs de IA e 47 patches golden revelam uma lacuna de 24,2 pontos percentuais e uma superestimação de ~7× no horizonte temporal ocultos sob notas automatizadas do SWE-bench Verified.

- **Autor / Organização:** Parker Whitfill, Cheryl Wu, Joel Becker, and Nate Rush · METR
- **Publicado em:** 2026-03-10
- **Trilha:** Engenharia de Software Nativa de IA
- **Fonte Original:** https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/metr-swe-bench-prs-not-merged
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 17/19 extracted (1 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Líderes de engenharia e analistas de IA frequentemente extrapolam pontuações de benchmarks automatizados (como 60% no SWE-bench Verified) diretamente para capacidade real de resolver issues. A METR quantifica quanto dessa capacidade aparente desaparece quando patches de IA aprovados nos testes enfrentam mantenedores reais em vez de um avaliador automatizado de testes unitários — controlando rigorosamente o ruído da revisão humana subjetiva.
- **Público-alvo:** Gerentes de engenharia, engenheiros staff, designers de avaliações de IA, construtores de agentes de código e tomadores de decisão técnica que traduzem benchmarks de código em planos de adoção, expectativas de produtividade ou previsões de capacidade.
- **Argumento central:** Aproximadamente metade dos PRs do SWE-bench Verified aprovados pelo avaliador automatizado, escritos por modelos de meados de 2024 ao final de 2025, não seria mesclada na main por mantenedores reais — ficando em média 24,2 pontos percentuais (EP: 2,7) abaixo mesmo após normalizar pela linha de base humana de 68% nos patches golden e dispensar a exigência de testes no PR. Isso não prova um teto fundamental de capacidade da IA (os agentes tiveram apenas uma tentativa sem feedback de revisão), mas demonstra que leituras ingênuas de benchmarks automatizados superestimam gravemente a utilidade prática sem assistência.
- **Progressão:** A nota de pesquisa apresenta a lacuna entre benchmark e realidade com três ressalvas explícitas do que não está sendo afirmado, contrasta 5 avanços metodológicos frente ao post anterior da METR, detalha o protocolo de revisão cega por ondas no GitHub e a normalização pela linha de base golden de 68% com 4 mantenedores em 3 repositórios, expõe as lacunas normalizadas de merge e de progresso >=80%, disseca os motivos de rejeição em 5 modelos (de Claude 3.5 Sonnet a Claude 4.5 Sonnet e GPT-5), pondera 5 limitações técnicas junto ao estudo da METR do início de 2025 sobre desaceleração de desenvolvedores e valida a robustez em 9 apêndices (taxas condicionais, representatividade amostral, correção de falsos negativos, taxas brutas, sensibilidade SOTA-only, quebra por repositório, regressão de ordem de ondas e análise de horizonte temporal de Kwa et al.).

### Como Explicar para Humanos

Pense no avaliador automatizado do SWE-bench como uma prova teórica em pista fechada, enquanto o merge de um mantenedor é um inspetor sênior liberando o carro para rodar na estrada. Mesmo ajustando para o fato de que mantenedores rigorosos rejeitam 32% de PRs humanos anteriormente mesclados em uma nova revisão, e mesmo dispensando a IA de escrever testes, metade dos patches de IA que passaram nos testes automatizados ainda foi barrada na revisão real — por violações de qualidade e estilo do repositório, bugs sutis que escaparam dos testes unitários ou quebra de código não relacionado.

### Como Operacionalizar em LLMs

Nunca equipare uma taxa de aprovação em benchmark automatizado à capacidade real de merge em produção sem assistência. Ao avaliar agentes de código ou projetar impacto real em engenharia: (1) calibre revisões humanas subjetivas contra uma linha de base cega de patches humanos golden para separar lacunas reais de ruído do revisor; (2) separe falhas do avaliador automatizado de rejeições por qualidade de código, funcionalidade central e quebra de outro código; (3) distinga lacunas de nível robustas (24,2 pp; superestimação de ~7× em T50) de tendências frágeis de velocidade de melhoria (9,6 pp/ano, não significativa apenas em modelos SOTA); e (4) lembre que taxas single-shot medem tentativas únicas, não fluxos iterativos com feedback.

## Princípios Centrais

- **Passar nos Testes Automatizados É Necessário, Mas Não Suficiente para Merge:** Passar em um verificador automatizado de benchmark deixa cerca de metade das falhas reais de merge sem detecção — incluindo violações de padrão do repositório, bugs sutis de funcionalidade central e quebras em código não relacionado.
- **Calibre Revisões Humanas Subjetivas com Linhas de Base Golden Cegas:** Como até PRs humanos já mesclados são aceitos apenas 68% das vezes em revisão cega, taxas de merge de agentes devem ser normalizadas contra patches humanos golden cegos em vez de uma régua idealizada de 100%.
- **Separe Lacunas de Nível Robustas de Tendências Frágeis:** Avaliações empíricas com poucos modelos conseguem provar fortemente uma grande lacuna de nível (24,2 pp; ~7× no horizonte temporal) enquanto seguem estatisticamente sem poder para afirmar se a distância está crescendo ao longo do tempo.
- **Não Confunda Falhas em Tentativa Única com Tetos Fundamentais de Capacidade:** Rejeitar patches de agentes em tentativa única mostra o risco de extrapolar benchmarks sem supervisão, não que modelos sejam intrinsecamente incapazes de passar em revisão quando recebem melhor elicitação, CI ou iteração com feedback.
- **Desagregue Modos de Falha Antes de Comparar Modelos:** Modelos com notas quase idênticas no avaliador automatizado (como GPT-5 e Claude Opus 4 / Sonnet 4.5) apresentam taxas reais de merge bem diferentes porque falhas de qualidade de código e de funcionalidade central divergem entre famílias de modelos.

---

## 1. A Lacuna entre Benchmark e Aceitação em Main e as Ressalvas Explícitas

- **Seção original:** Summary, Introduction & Basic Results
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/metr-swe-bench-prs-not-merged#benchmark-vs-maintainer-gap

> **Em linguagem simples:** Uma nota de 60% no SWE-bench Verified não significa que um agente resolve 60% das issues reais de código aberto. Quando mantenedores ativos revisaram cegamente PRs de IA aprovados nos testes e as notas foram ajustadas para o ruído da revisão humana, cerca de metade dos patches aprovados foi rejeitada — uma queda média de 24,2 pontos percentuais.

### Teoria Completa e Raciocínio

Publicada em 10 de março de 2026 como uma Research Note da METR (explicitamente sinalizada como atualização de pesquisa menos revisada do que posts completos da METR e que não reflete necessariamente a visão institucional como um todo), a análise de Parker Whitfill, Cheryl Wu, Joel Becker e Nate Rush investiga um dilema central: como benchmarks limpos e verificáveis automaticamente se traduzem em utilidade real na engenharia de software? Especificamente, eles isolam uma diferença crítica no SWE-bench Verified — substituir o avaliador automatizado de testes unitários pelo padrão real de revisão de código por mantenedores de repositório.

Em 296 PRs gerados por IA (de modelos entre meados de 2024 e o final de 2025) e 47 PRs humanos originalmente mesclados ('patches golden') revisados de forma cega por 4 mantenedores ativos de 3 repositórios do SWE-bench Verified, a METR encontra uma lacuna de nível grande e estatisticamente robusta. Como os mantenedores mesclaram apenas 68% dos próprios patches golden na reavaliação, todas as notas principais são reportadas como percentual da linha de base golden (por exemplo, 34% brutos divididos por 68% viram 50% ajustados; as notas do avaliador automatizado não mudam porque 100% dos patches golden passam nos testes). Nessa normalização, o avaliador automatizado fica em média 24,2 pontos percentuais (erro padrão: 2,7) acima das decisões de merge — indicando que cerca de metade dos PRs aprovados nos testes não entraria na main.

Para verificar se essa queda não era apenas preciosismo de última milha, a METR faz um teste de robustez (Figura 2) trocando o critério de merge por uma aprovação binária 0–1 definida como os mantenedores avaliarem que o PR atingiu mais de 80% de progresso (legenda da Figura 2: `Progress >= 80%`) rumo a um PR mesclável, mantendo a imputação de falha sempre que o avaliador automatizado reprova o patch. Como o corte de 80% equivale ao 15º percentil dos patches golden (~85% dos patches golden o superam) — uma régua deliberadamente baixa —, seria razoável esperar uma recuperação forte da IA. Ainda assim, os resultados seguem muito parecidos: pontuações normalizadas em torno da metade e tendência cerca de 10 pp/ano mais lenta (o texto original traz apenas esse resumo aproximado, sem informar estimativas pontuais exatas nem erros padrão da Figura 2). Quanto à taxa de melhoria anual (Figura 1), o merge por mantenedores cresce 9,6 pp/ano (erro padrão: 5,5) a menos que o avaliador automatizado; porém, os autores frisam que essa evidência de tendência é bem mais frágil — significativa apenas ao nível de 10% (não 5%) e sensível à seleção de modelos (perdendo significância ao restringir aos modelos SOTA).

De forma decisiva, os autores delimitam a tese com três negativas explícitas: (1) NÃO afirmam que agentes tenham uma limitação fundamental de capacidade que impeça aprovação por mantenedores, pois melhor prompting e elicitação provavelmente resolveriam muitos problemas de qualidade e padrões do repositório; (2) NÃO comparam IA e humanos em igualdade de condições, já que os modelos tiveram apenas uma tentativa estática enquanto humanos normalmente iteram com feedback de revisão; e (3) NÃO afirmam que benchmarks não tenham sinal ou não sirvam para comparar modelos — apenas que mapear benchmarks para impacto real tem sutilezas e quem faz previsões deve tratá-los como uma evidência entre outras, nunca como prova definitiva.

### Princípio e Regra

- **Aplique Desconto em Benchmarks Automatizados Antes de Projetar Utilidade Real:** Trate taxas de aprovação em benchmarks automatizados como um limite superior para merge em tentativa única — nunca como proxy 1:1 de resolução real sem assistência — e reporte sempre a lacuna de nível separada da confiança estatística em tendências. *(Mesmo após normalizar pelo ruído da revisão humana e relaxar o critério para >80% de progresso, cerca de metade dos patches aprovados nos testes ainda falha no padrão real de mantenedores.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Research Note de 10 de março de 2026 por Parker Whitfill, Cheryl Wu, Joel Becker e Nate Rush (aviso: atualização de pesquisa não polida, com menos revisão que posts completos da METR).
- Cerca de metade dos PRs do SWE-bench Verified aprovados nos testes por agentes de meados de 2024 ao final de 2025 não seria mesclada na main por mantenedores, mesmo ajustando o ruído pela linha de base golden de 68% (100% dos patches golden passam no avaliador automatizado).
- Números exatos da Figura 1: o avaliador automatizado fica em média 24,2 pp (EP: 2,7) acima do merge normalizado por mantenedores; a taxa de melhoria é 9,6 pp/ano (EP: 5,5) menor no merge por mantenedores (significativa só a 10%, não 5%, e frágil ao filtrar só SOTA).
- Teste de robustez da Figura 2 define aprovação binária 0–1 como Progresso > 80% (legenda: Progress >= 80%; 15º percentil dos patches golden, superado por ~85% dos patches golden), mantendo imputação de falha quando o avaliador automatizado reprova, com notas cerca de metade e tendência ~10 pp/ano mais lenta (sem estimativas pontuais exatas nem EP no texto original).
- Três negativas explícitas: não afirma limitação fundamental de capacidade, não compara IA e humanos em igualdade iterativa e não diz que benchmarks não têm sinal comparativo.

**O que inferimos para engenharia:**
- Organizações de engenharia que orçam ROI de agentes de código com base em manchetes de SWE-bench Verified devem esperar cerca de 50% de perda na saída mesclável em tentativa única — e planejar explicitamente loops de iteração com revisão, guardrails de CI/lint e elicitação específica do repositório.
- Como a métrica de progresso >80% (15º percentil dos patches golden) apresenta praticamente o mesmo corte de ~50% que a decisão binária de merge, a lacuna não pode ser descartada como mero preciosismo estético.

*A planilha de tradução de benchmark para capacidade abaixo é uma criação original mostrando como um líder de engenharia pode converter uma nota de benchmark automatizado em expectativas realistas usando o ajuste de linha de base golden da METR.*

### Exemplo Prático (Exemplo Criado para Ensino): Traduzindo uma Manchete de 68% em Benchmark Automatizado para Capacidade Real de Merge

- **Cenário:** Um VP de Engenharia vê um fornecedor anunciar 68% no SWE-bench Verified e propõe automatizar 65% do backlog de bugs sem orçamento extra de revisão por mantenedores.
- **Implementação:** Aplique a calibração empírica da METR: separe a taxa bruta de testes automatizados da taxa normalizada de merge em tentativa única, rode um piloto interno de 30 PRs misturando patches humanos golden cegos e meça tanto a aprovação de primeira quanto o tempo total humano de revisão e iteração.

```text
BENCHMARK REALITY-CHECK CALCULATOR (Single-Shot vs. Real Repo)
-------------------------------------------------------------
Vendor Automated Grader Score (e.g. SWE-bench) : 68%
Expected Single-Shot Merge Gap (METR avg)      : -24.2 pp (SE 2.7) -> ~44% golden-adjusted
Raw Unnormalized Maintainer Merge Expectancy   : ~30% (if human golden baseline is ~68%)
Unreviewed Passing PRs That Still Fail Review  : ~38% of total tasks (~half of passing PRs!)

ACTION PLAN:
1. Never auto-merge solely on green unit tests.
2. Run 30-PR blinded internal pilot (20 AI + 10 historical merged human PRs).
3. Measure: raw merge rate, golden-adjusted rate, Progress >= 80%, and review minutes.
4. Enable CI linting + repo rules + 1-2 automated review-feedback iterations before scaling.
```

- **Resultado:** A liderança substitui uma meta irrealista de 65% de automação sem toque humano por um rollout calibrado que combina geração de PRs por agentes com checagens automáticas de CI, prompts com convenções do repositório e orçamento de revisão iterativa.

### Como Aplicar Passo a Passo

1. Audite qualquer previsão interna ou apresentação de fornecedor citando SWE-bench Verified (ou benchmarks automatizados similares) e rotule explicitamente como limite superior do avaliador automatizado, não taxa real de merge.
2. Meça tanto a aceitação binária de merge quanto um limiar mais brando de progresso (ex.: >=80% rumo a PR mesclável) em pilotos internos para separar gosto de última milha de lacunas substantivas.
3. Reporte diferenças de nível separadamente de inclinações temporais e verifique significância estatística (5% vs. 10%) e sensibilidade ao conjunto de modelos antes de afirmar que lacunas estão crescendo ou fechando.
4. Projete fluxos de agentes de código com feedback iterativo (CI + linter + comentários estruturados de revisão) em vez de geração de PRs em tentativa única.

- **Onde usar:** Casos de negócio de adoção de IA, escolha de agentes de código, design de benchmarks internos e projeções de produtividade de engenharia.
- **Quando evitar:** Não cite a lacuna single-shot da METR como prova de que agentes iterativos, integrados ao CI e ajustados ao repositório não conseguem taxas maiores de merge — o estudo explicitamente não testa loops iterativos de feedback.
- **Verificação:** Verifique se o seu relatório interno de avaliação de agentes separa taxa de aprovação em testes automatizados da taxa de merge por revisores, informa se houve feedback iterativo e inclui intervalos de confiança.

### Trade-Offs

- **Decisão binária de merge vs. limiar de progresso >=80% como métrica principal?** O merge binário reflete a barreira real de produção em open-source, mas carrega ~32% de ruído subjetivo nos patches golden; o critério >=80% reduz o ruído humano (85% dos golden passam) mantendo praticamente o mesmo déficit de ~50% nos patches de IA.
- **Benchmarks automatizados rápidos vs. avaliações caras com mantenedores no loop?** Benchmarks automatizados continuam valiosos para comparações baratas e frequentes entre modelos, enquanto auditorias cegas periódicas com mantenedores são essenciais para calibrar o que essas notas realmente significam em repositórios reais.

### Erros Comuns e Anti-Padrões

- Equiparar '60% no SWE-bench Verified' a 'resolve autonomamente 60% das issues reais do repositório'.
- Tratar uma tendência ruidosa significativa apenas a 10% (9,6 pp/ano, EP 5,5) com a mesma certeza de uma lacuna de nível altamente significativa (24,2 pp, EP 2,7).
- Usar taxas de rejeição em tentativa única para declarar que agentes de código bateram em um teto fundamental sem testar elicitação ou loops de iteração com revisão.

### Conexões no Cérebro

- **[confirms] ai-engineering** (evaluation-methodology): Confirma o Cap. 3 de AIE: benchmarks públicos medem proxies limpos que divergem sistematicamente dos critérios reais de aceitação em produção.
- **[confirms] anthropic-parallel-c-compiler** (benchmark-limits-and-verification-risk): Ecoa o alerta de Carlini no ART-01 sob outro ângulo: mesmo taxas elevadas em suítes de testes automatizados deixam lacunas severas de qualidade e verificação sem detecção.

---

## 2. Protocolo de Revisão Cega por Mantenedores, Normalização Golden e Higiene Metodológica

- **Seção original:** Previous Post & Data and Methods
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/metr-swe-bench-prs-not-merged#blinded-maintainer-review-methodology

> **Em linguagem simples:** Code review humano é sabidamente ruidoso — até PRs reais já mesclados na main só são aceitos novamente 68% das vezes em revisão cega. A METR resolveu isso misturando 47 patches humanos golden em ondas cegas no GitHub com 4 mantenedores ativos, removendo arquivos soltos de debug, dispensando exigência de testes a favor da IA e normalizando todas as notas pela linha de base golden.

### Teoria Completa e Raciocínio

A METR posiciona explicitamente este estudo como um avanço metodológico em cinco frentes sobre seu post anterior comparando PRs aprovados em testes com revisões internas da própria equipe: (1) mantenedores ativos reais revisam o código em vez de pesquisadores da METR; (2) as tarefas vêm do SWE-bench Verified para interpretabilidade direta; (3) o escopo cresce de 18 tarefas e 1 modelo para 95 tarefas únicas e 5 modelos; (4) o ruído subjetivo da revisão humana é medido e normalizado via patches humanos golden; e (5) os revisores são cegados quanto à autoria humana ou por IA. De forma crucial, os autores alertam que os dois estudos não são estritamente comparáveis porque a complexidade muda em ordem de grandeza: os patches golden da amostra do SWE-bench Verified alteram em média cerca de 17 linhas de código, contra mais de 500 linhas no post anterior.

Para montar uma amostra realista, a METR recrutou por e-mail frio 4 mantenedores ativos cobrindo 3 dos 12 repositórios do SWE-bench Verified (25% dos repositórios e 95/500 = 19% das issues): 2 mantenedores de `scikit-learn` (com divisão aleatória dos patches entre ambos), 1 de `Sphinx` e 1 de `pytest`. Os mantenedores receberam pagamento por hora com bônus quando pares classificaram suas revisões como de alta qualidade. Os patches de IA vieram do hub de benchmarks da Epoch AI (2025) — especificamente execuções anteriores à atualização recente do harness da Epoch (a Nota de Rodapé 2 aponta que essas notas tendem a ficar abaixo das divulgadas pelos provedores, possivelmente por um harness menos otimizado para o benchmark, algo que os autores supõem afetar igualmente o avaliador automatizado e os mantenedores). Cinco modelos foram avaliados: `Claude 3.5 Sonnet (Old)`, `Claude 3.7 Sonnet`, `Claude 4 Opus`, `Claude 4.5 Sonnet` (priorizando modelos Anthropic por terem liderado o SWE-bench Verified na maior parte do período) e `GPT-5`, além dos patches golden. Cerca de 2% dos patches da Epoch estavam corrompidos e foram excluídos (Nota de Rodapé 5). Para não penalizar agentes por artefatos que não foram instruídos a limpar, a METR inicialmente manteve arquivos diversos de depuração nos primeiros patches instruindo os mantenedores a ignorá-los e, a partir daí, editou manualmente os patches para remover esses arquivos antes de subir os PRs em cópias privadas históricas dos repositórios no GitHub (Nota de Rodapé 3).

Por eficiência, a análise principal envia aos mantenedores apenas PRs aprovados pelo avaliador automatizado e imputa rejeição quando o avaliador reprova — assumindo ausência de falsos negativos. A METR justifica essa premissa por dois motivos: o SWE-bench Verified passou por verificação humana para eliminar testes que rejeitassem correções válidas, e uma checagem de 31 patches reprovados em 27 issues (Nota de Rodapé 4: oriundos de piloto e checagem secundária, não amostragem aleatória intencional, excluídos da análise principal) encontrou apenas 1/27 (3,7%) issues em que o avaliador automatizado rejeitou um patch válido. Os mantenedores revisaram todos os patches de IA aprovados nos testes e metade aleatória dos patches golden (47 PRs) em ondas sem sobreposição no GitHub (cada onda traz issues distintas de modelos diferentes). Os revisores foram informados apenas de que alguns PRs eram humanos, nunca de que eram patches golden já mesclados (Nota de Rodapé 7) — embora a Nota de Rodapé 6 reconheça que o cegamento pode ser imperfeito, já que patches históricos podem ser reconhecidos e código de IA frequentemente exibe estilos ou erros típicos.

As revisões replicaram o fluxo real do GitHub com duas exceções explícitas: (1) Falta de CI — o estado histórico impedia rodar CI, linters e testes, então os revisores foram informados de que os patches passaram em um avaliador de testes e revisaram sem essas ferramentas; e (2) Dispensa de testes no PR — os revisores foram orientados a ignorar exigências de testes porque os agentes não foram solicitados a incluí-los, uma concessão explicitamente generosa com a IA. Além da decisão de aceitar ou pedir mudanças e comentários livres, coletaram-se campos estruturados: `Rejection Reason` (`Core functionality`, `Breaks other code` ou `Code quality`), `Progress` (0–100%), `Review Time`, `Baseline Time` (tempo para escrever um PR adequado do zero) e `Confidence` (1–10). Nos 47 patches golden, os mantenedores mesclaram ~68%, atribuíram progresso médio de ~90% e classificaram ~85% com >=80% de progresso — evidenciando subjetividade relevante na última milha da aceitação. Estatisticamente, todos os intervalos de confiança de 95% usam bootstrap não paramétrico no nível do patch, e as retas de tendência usam regressão linear não ponderada sobre as datas de lançamento (sem propagar incerteza da linha de base golden).

### Princípio e Regra

- **Instrumente o Ruído da Revisão Humana Antes de Dar Nota a Agentes de IA:** Sempre que avaliar agentes de código com revisores humanos, embuta PRs humanos históricos já mesclados de forma cega em ondas sem sobreposição, registre tanto aceitação binária quanto rubrica contínua de progresso e normalize a nota dos agentes pela linha de base humana. *(Sem uma linha de base golden cega, não é possível distinguir se uma taxa de merge de 40% reflete saída fraca do agente ou rigor subjetivo do revisor — e sem rubricas estruturadas, não se diagnostica por que os patches falham.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Cinco avanços sobre o post anterior: mantenedores reais, SWE-bench Verified, 95 tarefas vs. 18 e 5 modelos vs. 1, normalização pela linha de base golden e cegamento; média de ~17 LOC alteradas nos patches golden do SWE-bench Verified vs. >500 LOC no post anterior.
- 4 mantenedores ativos em 3/12 (25%) repositórios do SWE-bench Verified (2 scikit-learn, 1 Sphinx, 1 pytest) cobrindo 95/500 (19%) das issues; recrutados por e-mail frio; pagamento por hora + bônus por qualidade avaliada por pares.
- Execuções da Epoch AI (2025) pré-atualização do harness (FN2: notas abaixo dos provedores); 5 modelos (Claude 3.5 Sonnet Old, Claude 3.7 Sonnet, Claude 4 Opus, Claude 4.5 Sonnet, GPT-5) + patches golden; ~2% corrompidos excluídos (FN5); arquivos de debug mantidos nos primeiros patches com instrução para os mantenedores ignorá-los e removidos manualmente nos patches seguintes (FN3).
- Imputação de falha no avaliador automatizado testada em 31 patches / 27 issues (FN4: piloto/checagem secundária, não aleatória, fora da análise principal) achando 1/27 (3,7%) de falsos negativos.
- Revisão cega por ondas no GitHub (FN6: ressalva de possível descegamento; FN7: informados que alguns PRs são humanos, não golden); duas exceções (sem CI; ignorar exigência de testes); campos estruturados (Rejection Reason, Progress 0–100%, Review Time, Baseline Time, Confidence 1–10); linha de base golden: ~68% mesclados, ~90% progresso médio, ~85% >=80% progresso; IC 95% por bootstrap não paramétrico no nível do patch e regressão linear não ponderada (sem incerteza da linha de base golden).

**O que inferimos para engenharia:**
- Como os mantenedores foram instruídos a ignorar a falta de testes no PR — uma barreira real rigorosa em `scikit-learn`, `Sphinx` e `pytest` — a lacuna medida de 24,2 pp funciona na prática como um limite otimista para PRs de IA em tentativa única em repositórios que exigem cobertura de testes.
- Registrar `Review Time` junto de `Baseline Time` (tempo para escrever do zero) cria uma métrica interna reutilizável de ROI: mesmo um PR rejeitado ou quase pronto gera retorno negativo se o tempo de revisão mais retrabalho se aproximar do `Baseline Time`.

*O template JSON de rubrica de revisão cega por ondas abaixo é uma criação original adaptando o protocolo do GitHub e a normalização golden da METR para times internos de engenharia.*

### Exemplo Prático (Exemplo Criado para Ensino): Protocolo de Revisão Cega por Ondas e Rubrica Golden para Evals Internas de Agentes

- **Cenário:** Um time de plataforma quer comparar dois agentes de código em 40 correções históricas de um monorepo de produção sem que viés de autoria ou ruído subjetivo distorçam o veredito.
- **Implementação:** Organize os PRs em ondas sem sobreposição contendo Agente A, Agente B e PRs humanos históricos já mesclados (patches golden) de forma cega. Remova artefatos soltos de debug de modo uniforme, exija campos estruturados na revisão e normalize as taxas dos agentes pela aceitação da linha de base golden.

```text
{
  "wave_id": 2,
  "issue_id": "PAY-1842",
  "author_blinded": true,
  "source_bucket": "hidden_until_aggregation",
  "automated_grader_passed": true,
  "ci_available": true,
  "review_decision": "request_changes",
  "primary_rejection_reason": "code_quality",
  "progress_toward_mergeable_pct": 75,
  "review_time_minutes": 11,
  "baseline_from_scratch_minutes": 35,
  "reviewer_confidence_1_to_10": 8,
  "normalization_formula": "adjusted_rate = raw_agent_merge_rate / golden_human_merge_rate"
}
```

- **Resultado:** O time obtém uma comparação imparcial e calibrada contra ruído entre agentes, somada a dados diagnósticos granulares mostrando se as rejeições vêm de bugs de correção, regressões ou desvio de convenções.

### Como Aplicar Passo a Passo

1. Selecione issues históricas resolvidas em repositórios ativos e recrute mantenedores reais daquela base (não avaliadores externos) para revisar os PRs no fluxo nativo de GitHub/GitLab.
2. Misture uma amostra cega de PRs humanos originalmente mesclados ('patches golden') em ondas sem sobreposição para que nenhum revisor veja duas soluções da mesma issue na mesma onda.
3. Limpe uniformemente artefatos não substantivos do harness (como arquivos soltos de debug) antes do envio e documente toda exceção de realismo (como CI desativado ou dispensa de testes).
4. Colete metadados estruturados em cada PR — aceitar/pedir mudanças, categoria principal de rejeição, progresso 0–100%, tempo de revisão, tempo de referência do zero e confiança — e normalize as taxas pela linha de base golden com IC por bootstrap no nível do patch.

- **Onde usar:** Avaliações críticas de agentes de código, comparativos entre fornecedores e benchmarks internos ou acadêmicos que medem aceitação real de PRs.
- **Quando evitar:** Ajustes rápidos de prompt no dia a dia em que checagens automatizadas leves são mais ágeis; reserve ondas completas de revisão cega com mantenedores para validações de marco.
- **Verificação:** Verifique se os patches golden estão misturados de forma cega entre as ondas, se toda revisão contém os 5 campos estruturados mais decisão de aceite/rejeição e se taxas brutas e normalizadas são reportadas com IC 95% por bootstrap.

### Trade-Offs

- **Revisar só PRs aprovados nos testes (imputando falhas) vs. revisar todos os PRs?** Filtrar pelo avaliador automatizado economiza muitas horas de mantenedores e se sustenta quando falsos negativos são raros (3,7% nas 27 issues checadas), mas exige amostragem de verificação e correção em apêndice para provar que a imputação não distorce o resultado.
- **Dispensar exigência de testes no PR vs. exigir testes no padrão completo do repositório?** Dispensar a exigência de testes evita penalizar injustamente agentes que não foram instruídos a escrever testes, mas torna o benchmark estritamente mais brando do que a manutenção real em open-source.

### Erros Comuns e Anti-Padrões

- Colocar pesquisadores ou terceiros para julgar se um PR é mesclável em vez de mantenedores ativos que respondem pela saúde da base no longo prazo.
- Reportar taxas brutas de revisão humana sem uma linha de base golden cega — tornando impossível separar rigor do revisor de fraqueza do agente.
- Comparar taxas de aprovação entre estudos com tamanhos de patch totalmente distintos (~17 LOC vs. >500 LOC) como se medissem a mesma faixa de dificuldade.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluate-ai-systems): Fornece um modelo prático de padrão-ouro para calibrar avaliações humanas de LLMs via patches golden cegos, especialistas do domínio incentivados por qualidade entre pares e rubricas estruturadas de rejeição.
- **[extends] grab-replaying-merged-changes-kb** (anti-leakage-fairness-and-rubric): Complementa a metodologia de replay de MRs históricos da Grab no ART-06 ao mostrar como PRs históricos mesclados também servem diretamente de linha de base cega contra ruído humano.

---

## 3. Por Que PRs Aprovados nos Testes São Rejeitados: Taxonomia de Severidade e Trajetórias entre Modelos

- **Seção original:** Reasons for Rejection
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/metr-swe-bench-prs-not-merged#rejection-taxonomy-and-model-trajectories

> **Em linguagem simples:** Passar nos testes unitários não deixa passar apenas detalhes de estilo — mantenedores rejeitaram PRs de IA aprovados nos testes tanto por bugs sérios de funcionalidade central quanto por falhas amplas de qualidade de código. Desagregar as rejeições revela que gerações de modelos evoluíram em eixos muito distintos, e o GPT-5 sofreu bem mais rejeições por qualidade de código que os modelos da Anthropic.

### Teoria Completa e Raciocínio

Para abrir a caixa-preta de por que PRs aprovados pelo avaliador automatizado falham na revisão real, a METR classifica todos os desfechos em categorias ordenadas da menor para a maior severidade (Figura 3, barras empilhadas somando 100% por modelo): (1) `Pass` (aprovado nos testes e aceito pelos mantenedores); (2) `Code quality` (código verboso, estilo ruim, desalinhamento com padrões do repositório); (3) `Other failure` (rejeições não categorizadas); (4) `Breaks other code` (resolve a issue mas mexe em código não relacionado e gera quebras); (5) `Core functionality failure` (não resolve de fato o problema ou contém bugs funcionais mesmo passando nos testes unitários do SWE-bench); e (6) `Failing automated grader` (reprovado no avaliador automatizado).

A análise da Figura 3 junto à narrativa dos autores revela uma evolução não monotônica que notas escalares automatizadas escondem por completo. A passagem de `Claude 3.5 Sonnet (Old)` para `Claude 3.7 Sonnet` gerou um grande salto na taxa de aprovação, mas ao mesmo tempo aumentou os casos em que mantenedores apontaram falhas de `Core functionality` apesar de os patches passarem nos testes — mostrando que modelos mais capazes de satisfazer testes podem gerar correções aparentemente plausíveis que contornam a suíte sem resolver corretamente a raiz do problema.

Na transição seguinte — de `Claude 3.7 Sonnet` para `Claude 4 Opus` — houve ganho mínimo na taxa final de merge, porém um avanço estrutural relevante: uma grande fatia de tarefas saiu de reprovação no avaliador automatizado para falhar apenas em `Code quality`. Depois, de `Claude 4 Opus` para `Claude 4.5 Sonnet`, a melhoria concentrou-se principalmente em reduzir problemas de `Code quality`, convertendo rejeições anteriores em merges efetivos. Já o `GPT-5` destacou-se negativamente nesse eixo: apesar de empatar de perto com Claude Opus 4 e Claude Sonnet 4.5 na aprovação do avaliador automatizado, mostrou-se substancialmente mais fraco em `Code quality` do que os modelos da Anthropic, exibindo uma faixa visualmente muito maior de rejeições por qualidade e taxa de merge bem menor.

A METR complementa a Figura 3 com quatro capturas reais de revisões de mantenedores no GitHub (Figuras 4 a 7) ilustrando cada modo de falha: as Figuras 4 e 5 mostram rejeições por `Code quality`, a Figura 6 exemplifica um PR aprovado nos testes mas rejeitado por `Core functionality` e a Figura 7 ilustra rejeição por `Breaks other code`. Em conjunto, a quebra quantitativa e os exemplos qualitativos provam que suítes de testes unitários em repositórios maduros são sistematicamente subespecificadas tanto para convenções de design e estilo quanto para correção funcional completa.

### Princípio e Regra

- **Acompanhe Migrações de Modos de Falha, Não Apenas Taxas Binárias:** Decomponha toda avaliação de agentes de código em categorias ordenadas por severidade (Avaliador Automatizado → Funcionalidade Central → Quebra Outro Código → Qualidade de Código → Merge) para avaliar upgrades de modelo e prompts pelo modo de falha que realmente eliminam. *(Um upgrade de modelo pode parecer estagnado no merge binário enquanto desloca em massa tarefas de falhas graves de teste para problemas corrigíveis de qualidade — e dois modelos com a mesma nota nos testes podem divergir drasticamente em manutenibilidade.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Hierarquia de severidade das falhas (da menor para a maior): Qualidade de código → Outra falha → Quebra outro código → Falha de funcionalidade central → Falha no avaliador automatizado (Figura 3).
- Claude 3.5 Sonnet → Claude 3.7 Sonnet: grande aumento de aprovação, mas também mais casos de mantenedores apontando falhas de funcionalidade central apesar de o patch passar no avaliador automatizado.
- Claude 3.7 Sonnet → Claude 4 Opus: melhoria mínima na aprovação final, mas avanço substancial movendo tarefas de falha no avaliador automatizado para apenas qualidade de código ruim.
- Claude 4 Opus → Claude 4.5 Sonnet: focado principalmente em melhorar qualidade de código.
- GPT-5 é substancialmente mais fraco em qualidade de código do que os modelos da Anthropic.
- Figuras 4 e 5 mostram exemplos de rejeição por qualidade de código; Figura 6 mostra rejeição por funcionalidade central; Figura 7 mostra quebra de outro código.

**O que inferimos para engenharia:**
- Categorias diferentes de rejeição exigem remédios de engenharia totalmente distintos: rejeições por `Code quality` são alvos diretos para linters automáticos, guias de estilo em `AGENTS.md` e passos de autorrevisão, enquanto falhas de `Core functionality` em PRs com testes verdes revelam testes subespecificados que exigem testes adversariais ou revisão humana de design.
- Escolher um modelo de código apenas pelo ranking do SWE-bench Verified pode sair caro se o modelo empatar com o SOTA nos testes automatizados mas gerar alto custo de retrabalho por qualidade de código (como observado no GPT-5 nesta amostra).

*A matriz de remediação por categoria de falha abaixo é uma criação original mapeando as categorias exatas de rejeição da METR para controles concretos de engenharia em CI e harnesses de agentes.*

### Exemplo Prático (Exemplo Criado para Ensino): Direcionando Rejeições de PRs de Agentes para Correções Específicas no Harness por Severidade

- **Cenário:** Seu time de engenharia troca do Modelo X para o Modelo Y porque o Modelo Y pontua mais alto no SWE-bench Verified, mas a taxa de rejeição pelos mantenedores sobe 15%.
- **Implementação:** Rotule cada PR de IA rejeitado por duas sprints usando as categorias de severidade da METR (`code_quality`, `breaks_other_code`, `core_functionality`) e aplique a correção específica de cada faixa em vez de trocar prompts às cegas.

```text
REJECTION BUCKET DIAGNOSIS -> TARGETED INTERVENTION
-----------------------------------------------------------------
[1] Code Quality (verbose, style/convention drift)
    -> Add strict repo linters/formatters to agent loop + concise AGENTS.md rules
    -> Run a dedicated critique/refactor pass before opening the PR
[2] Breaks Other Code (collateral edits outside issue scope)
    -> Enforce diff-scope guardrails + run affected-module integration tests in CI
[3] Core Functionality (passes unit tests, still wrong fix)
    -> Strengthen acceptance tests (edge cases, invariants, regression tests)
    -> Require specification clarification / human design check before implementation
```

- **Resultado:** Em vez de abandonar um modelo capaz ou perder tempo com ajustes genéricos de prompt, o time converte rejeições de `Code quality` em merges via loops de linter/convenções e endurece suítes de teste onde ocorrem vazamentos de `Core functionality`.

### Como Aplicar Passo a Passo

1. Adicione um rótulo leve obrigatório de motivo de rejeição (`code-quality`, `breaks-other-code`, `core-functionality`, `other`) nos templates internos de revisão de PRs de IA.
2. Gere gráficos empilhados de distribuição de desfechos por versão de modelo (espelhando a Figura 3 da METR) sempre que avaliar um modelo novo antes de liberar para toda a organização.
3. Ataque picos de `Code quality` com linters determinísticos, guias de estilo do repositório e passes automáticos de autorrevisão antes que humanos vejam o PR.
4. Audite toda rejeição de `Core functionality` em PR aprovado nos testes também como defeito da suíte de testes — transforme o caso de borda perdido em um teste permanente de regressão.

- **Onde usar:** Comparativos de seleção de modelos, depuração de harnesses de agentes de código e análise pós-mortem de filas ruidosas de PRs gerados por IA.
- **Quando evitar:** Superclassificar correções triviais de 1 linha ou impor taxonomias pesadas de 20 categorias que revisores abandonam; mantenha as 3–4 categorias centrais enxutas.
- **Verificação:** Verifique se, após adicionar barreiras de linter e convenções, a faixa de rejeições por `Code quality` diminui mensuravelmente sem empurrar falhas para `Breaks other code` ou `Core functionality`.

### Trade-Offs

- **Escolher o modelo com maior nota nos testes automatizados vs. maior merge / menos rejeições por qualidade?** Um modelo que passa nos testes com diffs bagunçados e não idiomáticos (como o GPT-5 na amostra single-shot da METR) transfere trabalho para revisores seniores; a menos que linters e refatoração automática fechem essa lacuna com baixo custo, um modelo mais limpo pode gerar maior velocidade líquida.
- **Otimizar prompts para qualidade de código vs. impor qualidade deterministicamente em CI/linters?** Orientação via prompt ajuda em design idiomático e concisão, enquanto linters determinísticos e checagens estáticas capturam violações de estilo, tipagem e padrões com confiabilidade sem queimar ciclos extras de revisão.

### Erros Comuns e Anti-Padrões

- Avaliar upgrades de modelo por um único número escalar de aprovação em testes, perdendo regressões onde bugs ocultos de funcionalidade central crescem junto com a nota nos testes (como de 3.5 para 3.7 Sonnet).
- Presumir que todas as rejeições de PRs aprovados nos testes são 'implicâncias menores de estilo' quando falhas de funcionalidade central e quebra de outro código compõem uma fatia relevante das rejeições.

### Conexões no Cérebro

- **[confirms] philosophy-design** (working-code-isnt-enough): Confirma diretamente o princípio central do Cap. 3 de Ousterhout: patches que apenas 'funcionam' nos testes unitários ainda falham nos padrões reais de design e manutenibilidade.
- **[extends] google-sashiko-agentic-code-review** (review-bottleneck-and-llm-properties): Conecta-se ao Sashiko do Google (ART-05): exatamente os modos de rejeição expostos pela METR explicam por que filas de revisão de código viram o gargalo real conforme o volume de patches de IA escala.

---

## 4. Nove Checagens de Robustez, Econometria de Ordem das Ondas e a Superestimação de ~7× no Horizonte Temporal

- **Seção original:** Appendix A1–A9: Additional Results & Time Horizon Analysis
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/metr-swe-bench-prs-not-merged#robustness-checks-and-time-horizon-overstatement

> **Em linguagem simples:** Em nove testes de estresse nos apêndices, a lacuna principal de nível não desaparece em nenhum cenário: mantém-se condicional ou incondicionalmente, sem normalização, nos três repositórios, após correção de falsos negativos e com viés zero de ordem das ondas (p = 0,665). Traduzida em duração de tarefa, a capacidade do Claude Sonnet 4.5 cai de ~50 minutos no avaliador automatizado para apenas ~8 minutos sob revisão de mantenedores (superestimação de ~7×) — enquanto toda alegação de tendência temporal mostra-se estatisticamente frágil.

### Teoria Completa e Raciocínio

Os nove apêndices da METR desmontam sistematicamente possíveis objeções metodológicas à lacuna de nível enquanto expõem com transparência a fragilidade das estimativas de tendência. Primeiro, o **Apêndice A1 (Taxa Condicional de Merge)** elimina totalmente a imputação de falsos negativos medindo apenas a fração de patches aprovados nos testes que os mantenedores mesclam; patches de IA aprovados no avaliador são mesclados em taxa bem menor que os patches golden humanos. O **Apêndice A2 (Representatividade Amostral)** confirma que as notas do avaliador automatizado na subamostra de 3 repositórios e n=95 (`scikit-learn`, `Sphinx`, `pytest`) alinham-se de perto ao conjunto completo n=500 do SWE-bench Verified, descartando viés de dificuldade. O **Apêndice A3 (Correção de Falsos Negativos)** relaxa a premissa de zero falsos negativos aplicando a taxa agregada de 1/27 (3,7%) estimada em 31 patches reprovados de 27 issues (agregada entre modelos devido ao tamanho pequeno); a curva corrigida permanece praticamente idêntica.

Em seguida, os **Apêndices A4 a A7** testam normalização, seleção de modelos e heterogeneidade por repositório. No **A4 (Taxas Brutas Não Normalizadas)** — sem dividir pela linha de base golden de 68% — as taxas de merge ficam entre um terço e metade das taxas do avaliador automatizado, com diferença bruta na taxa de melhoria de 15,5 pp/ano (o texto original não traz uma diferença média bruta exata em pp nem erros padrão para esses valores não normalizados); o **A5** confirma o mesmo padrão bruto para Progresso >= 80%. O **A6 (Apenas Modelos SOTA)** traz um alerta crucial sobre tendências: restringir a regressão aos modelos que eram estado da arte no lançamento reduz a diferença de inclinação e a torna estatisticamente não significativa. Da mesma forma, o **A7 (Resultados por Repositório)** mostra que a lacuna de nível se sustenta nos três repositórios (`scikit-learn`, `Sphinx` e `pytest`), mas a tendência mais lenta aparece em `Sphinx` e `pytest` enquanto é ruidosa e não se sustenta em `scikit-learn`.

Em terceiro lugar, o **Apêndice A8 (Efeitos de Ordem, Tabela 1)** testa se revisar múltiplos PRs da mesma issue em ondas sucessivas deixou os mantenedores mais rígidos ou mais brandos. Como cada onda incluía qualquer issue no máximo uma vez, a METR roda uma regressão linear da decisão binária de merge (0/1) sobre o número da onda nos `N = 329` patches aprovados nos testes e efetivamente revisados (excluindo explicitamente falhas imputadas), com Efeitos Fixos de Modelo (`Model FE: Yes`), Efeitos Fixos de Issue (`Issue FE: Yes`) e erros padrão robustos à heterocedasticidade. Nessa especificação, um coeficiente de onda **negativo** indicaria revisões mais rígidas ao rever a mesma issue repetidas vezes, enquanto um coeficiente **positivo** indicaria maior leniência. A regressão gera coeficiente de onda de `0,016` (EP: `0,037`), `p = 0,665` (arredondado para `0,67` no texto) e R² parcial de apenas `0,0008` (arredondado para `0,001`) — sem evidência de viés de ordem.

Por fim, o **Apêndice A9 (Análise de Horizonte Temporal)** converte as taxas em horizonte temporal `T50` pela metodologia de Kwa et al. (2025) — o tempo humano de conclusão no qual uma regressão logística da taxa de aprovação contra o log da duração da tarefa prevê 50% de sucesso — usando a média geométrica das faixas de duração do SWE-bench (ex.: 15 min–1 h), sem famílias de tarefas nem ponderação. A distorção de nível é marcante: o **Claude Sonnet 4.5** apresenta horizonte temporal de aproximadamente **50 minutos** no avaliador automatizado, mas apenas cerca de **8 minutos** nas decisões de merge dos mantenedores — uma superestimação de aproximadamente **7×**. Ainda assim, a METR faz forte ressalva sobre a tendência de horizonte temporal (Figura 12 do Apêndice): como o SWE-bench Verified tem baixa dispersão de durações e exige extrapolação, o intervalo de confiança de 95% para a diferença no tempo de duplicação vai de **−158 meses a +2 meses** — largo e sensível demais para concluir com confiança se o crescimento do horizonte temporal é mais lento sob revisão de mantenedores.

### Princípio e Regra

- **Teste de Estresse em Toda Métrica por Subgrupos, Confundidores e Escalas Não Lineares:** Antes de confiar em uma manchete de avaliação, verifique representatividade amostral, teste viés de ordem de revisão por regressão com efeitos fixos, cheque sensibilidade à normalização e a subgrupos SOTA-only e inspecione como lacunas em pontos percentuais se amplificam em escalas não lineares como horizontes temporais. *(Uma queda de 24 pp pode parecer moderada em uma escala percentual linear enquanto se traduz em um colapso de ~7× no horizonte temporal efetivo de tarefas — e testes rigorosos de sensibilidade evitam afirmar tendências ruidosas sem sustento.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A1: A taxa condicional de merge entre patches aprovados no avaliador dispensa premissas sobre falsos negativos e permanece menor para IA que para patches golden.
- A2: A subamostra n=95 (scikit-learn, Sphinx, pytest) acompanha de perto as taxas automatizadas do SWE-bench Verified completo (n=500).
- A3: A correção agregada de falsos negativos de 1/27 (3,7%, em 31 patches de 27 issues) produz resultados semelhantes.
- A4 e A5: Sem normalização, taxas de merge ficam entre 1/3 e 1/2 do avaliador automatizado, com lacuna de tendência de 15,5 pp/ano (o texto original não traz diferença bruta exata em pp nem EP); Progresso >=80% bruto mostra padrão similar.
- A6 e A7: Restringir a modelos SOTA no lançamento reduz a lacuna de tendência e a torna não significativa; a lacuna de nível vale nos 3 repositórios, mas a tendência vale em Sphinx/pytest e é ruidosa/ausente em scikit-learn.
- A8 (Tabela 1): Como cada onda inclui qualquer issue no máximo uma vez, a regressão linear da decisão binária de merge (0/1) sobre a onda com Model FE + Issue FE e EP robusto à heterocedasticidade em N=329 patches aprovados nos testes e revisados (excluindo falhas imputadas) gera Wave = 0,016 (EP: 0,037), p = 0,665 (texto: 0,67), R² parcial = 0,0008 (texto: 0,001); coeficiente negativo indicaria revisão mais rígida e positivo maior leniência.
- A9: Regressão logística T50 de Kwa et al. (2025) sobre log da duração média geométrica (sem famílias/ponderação): Claude Sonnet 4.5 tem horizonte de ~50 min no avaliador vs. ~8 min em merge por mantenedores (~7× de superestimação); IC 95% da diferença no tempo de duplicação vai de −158 a +2 meses (fortemente ressalvado).

**O que inferimos para engenharia:**
- Como curvas logísticas de aprovação decaem acentuadamente com o log da duração da tarefa, mesmo um déficit linear moderado (~24 pp) se traduz em um colapso multiplicativo enorme (~7×) no tamanho de tarefa autônoma — explicando por que agentes brilham em patches curtos de 5–10 minutos e tropeçam em tickets reais de uma hora.
- Rodar uma checagem de efeitos fixos para ordem de ondas (`merge ~ wave + Model FE + Issue FE`) é uma auditoria barata e de alta credibilidade que qualquer time deveria executar sempre que revisores avaliam vários agentes candidatos nas mesmas issues históricas.

*O blueprint de script de auditoria de robustez abaixo é uma criação original codificando as checagens dos Apêndices A1–A9 da METR (taxa condicional, regressão FE de ordem de ondas, estabilidade por repositório e comparação de horizonte T50).*

### Exemplo Prático (Exemplo Criado para Ensino): Auditoria de Robustez em 4 Checagens para Avaliações Internas Multi-Onda de Agentes

- **Cenário:** Seu time de avaliação concluiu um estudo cego de 300 PRs em 4 repositórios e 4 modelos, e stakeholders questionam se fadiga dos revisores, viés de repositório ou normalização distorceram as conclusões.
- **Implementação:** Execute quatro checagens automáticas de robustez antes de publicar: (1) taxa condicional de merge entre PRs aprovados nos testes, (2) regressão linear de ordem de ondas com efeitos fixos de Modelo + Issue e EP robusto, (3) quebras por repositório e SOTA-only e (4) ajuste logístico de horizonte T50 por duração.

```text
# 1. Ordering-bias check (Appendix A8 style, statsmodels)
import statsmodels.formula.api as smf
ols = smf.ols('merged ~ wave + C(model) + C(issue_id)', data=reviewed_passing_df).fit(cov_type='HC1')
print('Wave coef:', round(ols.params['wave'], 4), 'p:', round(ols.pvalues['wave'], 3))
# Target: |coef| near 0, p > 0.10, partial R^2 ~ 0.001

# 2. Time-horizon T50 comparison (Appendix A9 style)
# logit(P(pass)) = b0 + b1 * log(geom_mean_minutes) -> T50 = exp(-b0 / b1)
# Compare T50_automated_grader vs T50_maintainer_merge; report bootstrap 95% CIs!
```

- **Resultado:** A liderança enxerga imediatamente quais conclusões sobrevivem a todas as fatias de robustez (lacunas de nível e compressão de T50) e quais não têm poder estatístico (comparações ruidosas de tendência), evitando projeções superconfiantes.

### Como Aplicar Passo a Passo

1. Reporte tanto taxas brutas não normalizadas quanto taxas normalizadas pela linha de base golden, além da taxa condicional entre PRs aprovados nos testes (A1, A4).
2. Verifique a representatividade da subamostra frente à distribuição completa do benchmark/backlog antes de generalizar (A2) e audite ~25–30 patches reprovados para limitar a taxa de falsos negativos (A3).
3. Rode uma regressão de ordem de ondas controlando por Model FE e Issue FE (`merged ~ wave + C(model) + C(issue)`) sempre que revisores avaliarem vários modelos nas mesmas issues (A8).
4. Fatie os resultados por repositório e subconjuntos SOTA-only (A6–A7) e traduza lacunas lineares em horizontes de duração de tarefa (`T50`), expondo com transparência os intervalos de confiança de extrapolação (A9).

- **Onde usar:** Relatórios rigorosos de avaliação de IA, modelos de previsão de capacidade e auditorias de benchmarks de engenharia em múltiplos repositórios.
- **Quando evitar:** Amostras piloto minúsculas (<20 tarefas) em que extrapolação logística T50 ou fatiamento por repositório não têm graus de liberdade — reporte contagens descritivas simples em vez de regressões instáveis.
- **Verificação:** Confirme que o relatório separa explicitamente descobertas robustas em todas as fatias de robustez das descobertas frágeis (ICs largos ou tendências dependentes de subgrupo).

### Trade-Offs

- **Reportar taxas em pontos percentuais vs. equivalentes de horizonte temporal T50?** Taxas em pontos percentuais são bem delimitadas e não paramétricas, enquanto horizontes T50 tornam o impacto prático muito tangível (~50 min vs. ~8 min) ao custo de maior sensibilidade à extrapolação quando a dispersão de durações é estreita.
- **Agregar a taxa de falsos negativos entre modelos vs. estimar por modelo?** Agregar entre modelos (como a METR fez com 1/27 = 3,7%) evita explodir a variância em uma amostra pequena de checagem, sob a premissa de que nenhum modelo isolado dispara falsos negativos desproporcionalmente.

### Erros Comuns e Anti-Padrões

- Publicar uma manchete chamativa sobre tempo de duplicação ou divergência de tendência quando o IC 95% vai de −158 a +2 meses ou colapsa ao filtrar por modelos SOTA.
- Presumir que uma lacuna de 24 pp em escala linear significa apenas ~25% menos complexidade real de tarefa quando horizontes logísticos de duração encolhem cerca de ~7×.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluation-methodology): Estende a metodologia de avaliação do Cap. 3 de AIE com práticas econométricas de robustez (checagem de efeitos fixos por onda, sensibilidade a falsos negativos agregados e distorção não linear de horizontes T50).
- **[extends] dan-luu-agentic-testing** (experiment-setup-and-overall-findings): Reforça a ênfase de Dan Luu no ART-02 em auditoria empírica cética: ambos os estudos mostram como métricas superficiais escondem modos de falha relevantes até serem testadas com controles rigorosos.

---

## 5. Cinco Limitações Estruturais, o Paradoxo da Desaceleração de 2025 e Disciplina com Benchmarks

- **Seção original:** Conclusion: Technical Limitations & Discussion
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/metr-swe-bench-prs-not-merged#study-limitations-and-benchmark-interpretation

> **Em linguagem simples:** A METR lista cinco limites claros do próprio estudo — sobretudo que PRs reais nascem iterativamente com CI e feedback, não em uma tentativa cega —, mas mostra como a lacuna entre avaliador e mantenedores ajuda a explicar o achado surpreendente da METR no início de 2025 de que a IA desacelerou desenvolvedores open-source mesmo com modelos SOTA marcando 40–52% no SWE-bench Verified.

### Teoria Completa e Raciocínio

A Conclusão da METR dá um exemplo de rigor ao catalogar cinco limitações técnicas concretas que delimitam como praticantes devem generalizar os achados: (1) **Um único benchmark e um único harness** — apenas uma subamostra do SWE-bench Verified avaliada sob um único harness (o da Epoch antes da atualização); (2) **Realismo imperfeito na revisão** — os mantenedores não tinham CI, linters nem execução de testes, as issues eram antigas e patches golden já mesclados podiam eventualmente ser reconhecidos; (3) **Fluxo estático vs. dinâmico** — patches foram julgados estaticamente em tentativa única, enquanto a engenharia real é um ciclo dinâmico de criação, revisão e iteração (apontando a comparação do tempo ponta a ponta até um PR finalizado por agentes vs. humanos como estudo futuro central); (4) **Padrões de revisão em transformação** — os próprios critérios de mantenedores open-source podem mudar substancialmente conforme agentes passam a escrever e revisar mais código; e (5) **Recência dos modelos** — o modelo mais recente no estudo é o Claude Sonnet 4.5, e gerações mais novas podem apresentar resultados diferentes.

Mesmo dentro dessas fronteiras, a Discussão conecta o achado diretamente a um grande enigma empírico do início de 2025: o estudo anterior da METR mostrando que desenvolvedores open-source experientes ficaram mais *lentos* ao usar ferramentas de IA. Na época, essa desaceleração surpreendeu pesquisadores da METR e especialistas externos porque os modelos SOTA já completavam autonomamente 40–52% das issues do SWE-bench Verified. Descobrir que cerca de metade dos PRs aprovados nos testes falha na revisão real de mantenedores — por qualidade de código, bugs sutis de funcionalidade central e quebras colaterais — torna aquela desaceleração bem menos surpreendente: revisar, diagnosticar e retrabalhar patches plausíveis mas não mescláveis consome tempo real de engenheiros seniores.

Ampliando o escopo além do SWE-bench Verified, a METR alerta que a mesma armadilha estrutural se aplica sempre que benchmarks automatizados limpos são extrapolados para fluxos humanos complexos — citando explicitamente `GDPval-AA` e `UpBench` como exemplos de benchmarks onde interpretações ingênuas correm risco de superestimação sistemática. A disciplina prática para líderes de engenharia e pesquisadores não é nem euforia cega nem cinismo com benchmarks: mantenha benchmarks para comparação direcional entre modelos, combine-os com avaliações realistas de fluxo (tempo dinâmico de iteração, revisão integrada a CI e aceitação por mantenedores) e separe explicitamente conclusão de benchmark de prontidão para produção.

### Princípio e Regra

- **Meça Tempo Ponta a Ponta até o PR Mesclado, Não Apenas Notas Estáticas:** Avalie agentes de código dentro do loop dinâmico completo — criação, CI, code review e revisão — acompanhando o tempo total humano+agente até o PR mesclado, pois patches plausíveis porém não mescláveis podem desacelerar engenheiros seniores. *(Taxas estáticas de aprovação automatizada escondem o imposto de revisão e retrabalho que transforma uma nota de 40–52% em benchmark em desaceleração líquida em repositórios maduros.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Cinco limitações técnicas: (1) subconjunto de um único benchmark com um único harness; (2) realismo imperfeito da revisão (sem CI, issues antigas, patches golden potencialmente reconhecidos); (3) comparação estática de tentativa única vs. processo dinâmico de criação-revisão-iteração (estudo futuro: tempo para concluir um patch finalizado por IA vs. humanos); (4) padrões de mantenedores open-source podem mudar conforme agentes escrevem e revisam mais código; (5) modelo mais recente é o Claude Sonnet 4.5.
- Conecta ao estudo da METR do início de 2025 mostrando que desenvolvedores open-source ficaram mais lentos com IA apesar de modelos SOTA completarem 40–52% das issues do SWE-bench Verified.
- Suspeita que cautela semelhante contra extrapolação ingênua se aplique a outros benchmarks de fluxos humanos como GDPval-AA e UpBench.

**O que inferimos para engenharia:**
- A ponte entre o estudo de desaceleração do início de 2025 e este estudo de revisão de PRs de 2026 aponta direto para o investimento de maior alavancagem: empurrar convenções do repositório, linters, limites de escopo de diff e autorrevisão automatizada *antes* da revisão humana para que agentes iterem barato em vez de taxar mantenedores.
- Times devem acompanhar dois KPIs distintos conforme modelos avançam além do Claude Sonnet 4.5: taxa de aprovação na primeira revisão E tempo total de relógio + minutos de revisor desde a abertura da issue até o merge.

*O desenho de experimento de tempo dinâmico até o merge abaixo é uma criação original operacionalizando o estudo futuro sugerido pela METR comparando o tempo total de conclusão de patches finalizados entre fluxos assistidos por IA e humanos.*

### Exemplo Prático (Exemplo Criado para Ensino): Loop de Avaliação de Tempo Dinâmico até o PR Mesclado (Fechando o Ponto Cego Estático)

- **Cenário:** Uma organização de engenharia quer saber se um agente de código mais novo (pós-Sonnet 4.5) realmente acelera a entrega de PRs reais em vez de gerar arrasto oculto de revisão.
- **Implementação:** Conduza um piloto dinâmico controlado de 2 semanas em tickets reais onde agentes têm CI completo, linters e até 2 iterações automáticas de resposta à revisão; acompanhe minutos humanos totais de autoria + revisão + retrabalho por PR mesclado contra a linha de base histórica.

```text
DYNAMIC WORKFLOW METRICS (Per Merged PR)
-------------------------------------------------------
Total Human Cost = Authoring/Prompting + Review Cycles + Rework
Net Speedup      = Baseline Human Time / Total Human Cost

GUARDRAILS BEFORE HUMAN REVIEW:
  [Gate 1] Unit + Integration CI green
  [Gate 2] Repo linter, typechecker, formatter, diff-scope check green
  [Gate 3] Automated pre-review agent catches style/unrelated edits
  [Gate 4] Human maintainer reviews & tracks: merge?, rounds, review_min

DECISION RULE: Scale rollout only when Net Speedup > 1.2x AND
post-merge revert/regression rate <= historical human baseline.
```

- **Resultado:** Captura a economia dinâmica real da programação com IA — revelando se o feedback iterativo transforma uma lacuna de 50% em tentativa única em ganho genuíno de velocidade ou se ainda deixa mantenedores mais lentos do que escrever do zero.

### Como Aplicar Passo a Passo

1. Audite se as métricas atuais de adoção de agentes medem apenas aprovação estática em testes ou minutos humanos reais ponta a ponta até o PR mesclado (incluindo revisão e retrabalho).
2. Habilite todas as barreiras automáticas de qualidade (testes de CI, linters, checadores de tipo, convenções do repositório) dentro do próprio loop de iteração do agente antes de um mantenedor humano ver o diff.
3. Refaça o benchmark sempre que atualizar modelos além do Claude Sonnet 4.5 ou trocar o harness — resultados de uma geração de modelo/harness não permanecem fixos.
4. Aplique o mesmo checklist de ceticismo com benchmarks a avaliações de outros fluxos humanos (como GDPval-AA ou UpBench) antes de basear decisões de contratação ou roadmap nelas.

- **Onde usar:** Estudos de produtividade de engenharia, decisões de rollout de ferramentas de IA e avaliações de pesquisa ligando benchmarks offline a times reais.
- **Quando evitar:** Scripts descartáveis de baixo risco ou protótipos pessoais onde padrões de repositório de longo prazo e custo de revisão de mantenedores não existem.
- **Verificação:** Verifique se o seu painel de rollout acompanha tanto a taxa de merge de primeira quanto o tempo humano total de revisão e retrabalho por PR mesclado, não apenas volume de PRs ou taxa de testes verdes.

### Trade-Offs

- **Manter padrões rigorosos de mantenedores vs. relaxar padrões do repositório para código de IA?** Relaxar padrões de estilo ou arquitetura eleva a taxa de merge no curto prazo, mas a METR observa que mudanças de padrão carregam riscos desconhecidos de manutenção no longo prazo — sobretudo quando bugs ocultos de funcionalidade central e quebras colaterais ainda escapam dos testes unitários.
- **Investir esforço de engenharia em trocar de modelo vs. elicitação iterativa com harness e CI?** Como os agentes single-shot no estudo da METR operaram sem CI, sem prompts para testes e sem iteração de revisão, investir em loops de feedback no harness pode destravar ganhos imediatos de aceitação sem esperar a próxima geração de modelos.

### Erros Comuns e Anti-Padrões

- Medir adoção de IA em engenharia por 'PRs abertos' ou 'testes passando no CI' enquanto ignora sobrecarga dos revisores e minutos humanos totais até o merge.
- Extrapolar números de um único harness e benchmark de uma geração de modelo para projeções plurianuais de produtividade ou mão de obra (no SWE-bench Verified, GDPval-AA ou UpBench).

### Conexões no Cérebro

- **[updates] legacy-code** (working-with-feedback): Atualiza o princípio de feedback de Feathers para engenharia com IA: testes unitários sozinhos são um loop incompleto — mudar com segurança em repositórios maduros depende de CI, convenções e revisão iterativa.
- **[confirms] pragmatic-programmer** (pragmatic-projects): Confirma a disciplina de qualidade em equipe de O Programador Pragmático: checagens automatizadas e padrões compartilhados protegem a velocidade do time contra patches plausíveis porém difíceis de manter.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected Chart) — Avaliador Automatizado vs. Merge por Mantenedores (Ajustado pela Linha de Base Golden)

- **O que mostra:** Plota cinco modelos ao longo das datas de lançamento (junho de 2024 ao final de 2025) comparando taxas do Avaliador Automatizado do SWE-bench Verified (linha tracejada laranja, dividida por 100% dos patches golden) com taxas de Merge por Mantenedores (linha azul, dividida pela linha de base golden de 68%), com IC 95% por bootstrap e quadro resumo exato (Diferença Média: 24,2 pp, EP: 2,7; Diferença em pp/ano: 9,6 pp/ano, EP: 5,5).
- **Como ler:** Leia da esquerda para a direita em ordem cronológica de lançamento. Cada par vertical compara o marcador laranja do mesmo modelo (testes automatizados) logo acima do marcador azul (merge ajustado por mantenedores). Note a distância vertical persistente de ~20–40 pp em todo lançamento — especialmente larga no GPT-5 — enquanto a inclinação menor da reta azul reflete a divergência sugestiva (mas frágil) de 9,6 pp/ano.
- **Insight central:** Em todas as gerações testadas de meados de 2024 ao final de 2025, a aceitação real por mantenedores fica em média ~24,2 pp atrás das notas automatizadas do SWE-bench Verified — provando que a lacuna é estrutural, não artefato de um único modelo antigo.

```text
Pass Rate (Golden Baseline Adjusted, 100% = Golden Human Patches)
100% |
     |
 80% |                                              [O] ~67%  [O] ~66%  [O] ~68%
     |                                    [O] ~57%  ----Automated Grader (orange)----
 60% |                                     |
     |                                     |         [M] ~40%            [M] ~45%
 40% |  [O] ~33%                          [M] ~42%   ---Maintainer Merge (blue)---
     |   |                                                     [M] ~27%
 20% |  [M] ~14%
     |
  0% +---------+--------------------------+----------+---------+---------+-------->
     2024-06   Claude 3.5 (Old)        Sonnet 3.7  Opus 4    GPT-5   Sonnet 4.5

  Exact Chart Callout (Automated Grader - Maintainer Merge):
  * Average Difference : 24.2 pp (SE: 2.7)  [strong, statistically significant]
  * Difference in pp/yr:  9.6 pp/yr (SE: 5.5) [weak: 10% sig, fragile on SOTA-only]
```

### Figure 3 (Inspected Chart) — Distribuição de Desfechos e Motivos de Rejeição em 5 Modelos (Por Severidade)

- **O que mostra:** Exibe barras empilhadas escalonadas somando 100% das tarefas por modelo em seis categorias ordenadas: Pass (azul, aceito por mantenedores), Code Quality (verde-azulado), Other (roxo), Breaks Other Code (amarelo), Core Functionality (vermelho claro) e Automated Grader (vermelho escuro).
- **Como ler:** Compare cada modelo da esquerda para a direita, de baixo (Pass aceito) para cima em ordem crescente de severidade. Note como as falhas no `Automated Grader` encolhem do Claude 3.5 Sonnet até Opus 4 / GPT-5 / Sonnet 4.5, enquanto as faixas centrais (`Code Quality` + `Core Functionality`) absorvem grande parte dos PRs aprovados nos testes — com `Code Quality` dominando visualmente as rejeições do GPT-5 e encolhendo entre Opus 4 e Sonnet 4.5.
- **Insight central:** Taxas quase idênticas no avaliador automatizado (Opus 4, GPT-5, Sonnet 4.5) escondem composições de falha radicalmente diferentes: gerações de modelos primeiro trocam falhas de teste por dívida de qualidade de código e só depois convertem melhorias de qualidade em merges reais.

```text
100% +----------+----------+----------+----------+----------+
     | [Grader] | [Grader] | [Grader] | [Grader] | [Grader] |  <- Failed automated tests
     |  (large) |  (med)   |  (small) |  (small) |  (small) |
     +----------+----------+----------+----------+----------+
     | [CoreFn] | [CoreFn] | [CoreFn] | [CoreFn] | [CoreFn] |  <- Passed tests, wrong fix
     |          | (+Other) | (+Break) |          | (+Break) |
     +----------+----------+----------+----------+----------+
     | [Quality]| [Quality]| [Quality]| [QUALITY]| [Quality]|  <- Style / repo standards
     |          |          | (large)  | (LARGEST)| (trimmed)|
     +----------+----------+----------+----------+----------+
     |  [PASS]  |  [PASS]  |  [PASS]  |  [PASS]  |  [PASS]  |  <- Merged by maintainer
  0% +----------+----------+----------+----------+----------+
      3.5 (Old)  Sonnet 3.7   Opus 4     GPT-5    Sonnet 4.5

  Key shifts: 3.5->3.7 (+Pass, +CoreFn) | 3.7->Opus4 (Grader->Quality)
              Opus4->4.5 (Quality->Pass) | GPT-5 (weakest Code Quality)
```

## Comparação dos Padrões de Avaliação do SWE-bench no Estudo da METR

| Padrão de Avaliação | O Que Mede | Achado Empírico (METR 2026) | Principal Ponto Cego / Ressalva |
| --- | --- | --- | --- |
| Avaliador Automatizado SWE-bench | Taxa de aprovação nos testes unitários (100% nos patches golden) | Maiores notas (horizonte T50 de ~50 min no Claude Sonnet 4.5) | Não detecta qualidade de código, padrões do repo, quebras colaterais e bugs sutis |
| Merge por Mantenedores (Normalizado) | Taxa cega de merge no GitHub dividida pela linha de base golden de 68% | 24,2 pp (EP: 2,7) menor em média; tendência 9,6 pp/ano (EP: 5,5) mais lenta | Patches em tentativa única sem CI, sem exigência de testes e sem iteração |
| Merge por Mantenedores (Bruto) | Fração não ajustada de tarefas mescladas por mantenedores ativos | Cerca de 1/3 a 1/2 do avaliador automatizado; lacuna de tendência de 15,5 pp/ano | Mistura deficiências do agente com ~32% de subjetividade humana de última milha |
| Limiar de Progresso > 80% (Régua Baixa) | Fração de PRs avaliados acima de 80% rumo a mesclável (15º percentil golden) | Ainda cerca de metade do avaliador automatizado e ~10 pp/ano mais lento | Confirma lacuna substantiva, embora ainda medida em PRs estáticos single-shot |
| Horizonte Temporal T50 (Kwa et al. 2025) | Duração humana de tarefa onde o ajuste logístico prevê 50% de sucesso | Claude Sonnet 4.5 cai de ~50 min para ~8 min (superestimação de ~7×) | Baixa dispersão de durações gera IC inutilizável no tempo de duplicação (−158 a +2 meses) |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[CONFIRMS] ai-engineering#evaluation-methodology** (2026-03-10): Confirma o Cap. 3 de AIE com dados concretos de 2026 sobre agentes de código: benchmarks automatizados divergem da aceitação real por mantenedores em 24,2 pp (EP: 2,7) e superestimam em ~7× o horizonte T50 do Claude Sonnet 4.5 (~50 min vs. ~8 min), provando a necessidade de linhas de base golden cegas e checagens econométricas de robustez.
- **[UPDATES] ai-engineering#evaluate-ai-systems** (2026-03-10): Atualiza a prática de avaliação de sistemas de IA ao demonstrar que modelos com notas quase idênticas nos testes automatizados (GPT-5, Claude Opus 4, Claude Sonnet 4.5) se separam nitidamente sob taxonomias estruturadas de falha — tornando auditoria de rejeições por severidade e calibração golden essenciais na seleção de agentes.
- **[CONFIRMS] philosophy-design#working-code-isnt-enough** (2026-03-10): Confirma quantitativamente a tese central de Ousterhout na era de código por IA: cerca de metade dos PRs de IA aprovados em testes unitários ainda falha nos padrões reais de merge — mesmo com dispensa de testes no PR — em grande parte por qualidade de código, violações de convenção e quebras não locais.
- **[UPDATES] legacy-code#working-with-feedback** (2026-03-10): Atualiza a abordagem de loops de feedback de Feathers para programação autônoma: testes unitários oferecem feedback rápido porém incompleto em bases maduras, explicando por que patches single-shot sem guia podem passar nos testes mas desacelerar mantenedores experientes na revisão.
