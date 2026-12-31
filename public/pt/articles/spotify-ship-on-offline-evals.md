# ART-17 · Quando É Possível Fazer Deploy Apenas com Evals Offline?

> Por que testes A/B limitam o risco de produto por design enquanto evals offline só o fazem por premissas frágeis — da atenuação por erro de medição (R² de 24% vs. 60%) ao paradoxo de Simpson, viés de juiz LLM dependente do braço e drift pós-deploy.

- **Autor / Organização:** Mårten Schultzberg (Principal Product Manager, Data Science) · Spotify
- **Publicado em:** 2026-11-19
- **Trilha:** IA Aplicada e Experimentação
- **Fonte Original:** https://engineering.atspotify.com/2026/11/when-can-you-ship-on-offline-evals-alone
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/spotify-ship-on-offline-evals
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 15/18 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Times que iteram em prompts, arquiteturas de agentes e LLMs subjacentes querem trocar testes A/B online que levam dias ou semanas por evals offline de poucas horas, mas carecem de um critério rigoroso para saber quando uma nota offline realmente limita o risco de lançar uma mudança que prejudica usuários reais.
- **Público-alvo:** Engenheiros de IA aplicada, cientistas de dados e experimentação, líderes de plataforma de ML e product managers projetando gates de release, pipelines de LLM-as-a-judge e estratégias de teste A/B para recursos com LLMs.
- **Argumento central:** Testes A/B online limitam o risco de prejudicar usuários por design via randomização, enquanto decidir apenas por evals offline só oferece garantias comparáveis mediante premissas fortes, difíceis de verificar e sujeitas a drift ao longo do tempo — exigindo um corpus homogêneo e permutável de experimentos, correção meta-analítica para atenuação por erro de medição, erros de juiz LLM independentes do braço, limiares de Matar/A/B/Lançar calibrados pelo poder de surrogacy e auditorias A/B aleatórias contínuas nas caudas de decisão.
- **Progressão:** O artigo formaliza o problema como estimar a distribuição condicional do efeito online verdadeiro dado o efeito offline observado, define um modelo simplificado de 4 premissas com normalidade bivariada, demonstra como o erro de medição atenua o R² (24% ingênuo vs. 60% verdadeiro), deriva um gate de 3 caminhos (Matar/A/B/Lançar) cujos limiares se alargam quando a correlação enfraquece e testa três falhas críticas do mundo real — agregação heterogênea (paradoxo de Simpson), viés de juiz LLM dependente do braço e censura de ground truth pós-deploy — concluindo por que o Spotify continua pareando evals offline com experimentos online.

### Como Explicar para Humanos

Pense em uma eval offline como um teste em túnel de vento e no teste A/B como voar com passageiros reais. Você só pode pular voos de teste se provar como a nota do túnel mapeia para a segurança real nesta mesma classe de aeronave — sem misturar jatos e planadores (paradoxo de Simpson), sem um sensor que favorece a asa de um fabricante específico (viés de juiz dependente do braço) e sem abolir voos de auditoria depois que passa a confiar no túnel (cegueira de drift). Mesmo quando o túnel é ótimo, sensores ruidosos fazem uma relação real de 60% parecer 24% se você não corrigir o erro de medição.

### Como Operacionalizar em LLMs

Ao avaliar se um time de IA pode lançar mudanças apenas por evals offline sem teste A/B: (1) formule o alvo como a distribuição condicional do efeito online real dado o efeito offline observado; (2) nunca confie em R² ingênuo — aplique correção meta-analítica de erro de medição antes de julgar a eval forte ou fraca; (3) estratifique experimentos históricos pareados em classes homogêneas para descartar paradoxo de Simpson; (4) audite juízes LLM especificamente para viés dependente do braço (crítico ao trocar modelos base por autopreferência) e não apenas viés constante; (5) opere um gate Matar/A/B/Lançar calibrado ao R² corrigido mais um pool aleatório de auditoria A/B nas caudas; e (6) mantenha evals offline pareadas com testes A/B online sempre que as premissas não forem verificáveis ou importarem métricas de longo prazo.

## Princípios Centrais

- **Testes A/B Limitam Risco por Design; Evals Offline Apenas por Premissa:** A randomização em testes A/B online limita diretamente o risco de prejudicar usuários reais, enquanto evals offline só entregam garantias equivalentes sob premissas fortes de distribuição, homogeneidade, erro e estabilidade.
- **Sempre Corrija o Erro de Medição Antes de Julgar Surrogacy:** Erro amostral nas evals offline, variância do juiz LLM e ruído dos testes A/B diluem sistematicamente o R² ingênuo (ex.: 24% observado vs. 60% verdadeiro); use modelos meta-analíticos de erro antes de descartar ou calibrar uma eval.
- **Calibre os Limiares de Lançar/Matar à Força da Correlação:** Sempre que R² < 1, ganhos offline fracos ainda podem prejudicar métricas online; quanto mais fraca a relação offline-online, mais extremos precisam ser os limiares, redirecionando quase tudo para testes A/B.
- **Audite Juízes LLM para Viés Dependente do Braço, Não Viés Genérico:** Viés constante independente do braço se cancela na diferença tratamento menos controle, mas viés dependente do braço (como autopreferência ao trocar modelos) distorce efeitos e surrogacy — podendo até inverter o sinal.
- **Audite as Caudas de Lançar e Matar contra a Censura Pós-Deploy:** Implantar um gate offline interrompe testes A/B justamente nas regiões onde ele decide; apenas um pool de auditoria aleatória preserva ground truth em todas as regiões para detectar drift.

---

## 1. Formalizando o Risco de Deploy por Eval e o Modelo Simplificado de Quatro Premissas

- **Seção original:** TL;DR, What do we need to know? & A simplified working model
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/spotify-ship-on-offline-evals#conditional-online-risk-and-working-model

> **Em linguagem simples:** Fazer deploy apenas por evals offline não é apenas ver se uma eval parece 'correlacionada' — exige conhecer a distribuição condicional de probabilidade do impacto online real dado qualquer delta offline observado, o que depende de quatro premissas estatísticas rigorosas.

### Teoria Completa e Raciocínio

Times modernos de produtos agênticos e baseados em LLMs usam uma caixa de ferramentas de avaliação com quatro peças: evals offline, avaliações humanas, testes A/B online e pesquisas com usuários. Sempre que um time altera um recurso de IA — como ajustar um prompt ou trocar o LLM subjacente — a tensão principal ocorre entre evals offline (testes rápidos em horas sobre um conjunto fixo de prompts amostrais antes que usuários reais vejam a mudança, geralmente avaliados por LLM-as-a-judge) e testes A/B online (randomização de usuários reais entre versão antiga e nova ao longo de dias ou semanas). A Figura 1 retrata o fluxo idealizado sequencial em que cada decisão passa por eval offline e depois por teste A/B; pular o A/B promete encurtar drasticamente os ciclos de feedback.

No paper complementar do Spotify ('When Can You Ship on Evals Alone?'), Schultzberg formaliza o que 'lançar apenas com evals offline' precisa garantir: tomar decisões de deploy a partir da eval offline mantendo estritamente limitado o risco de lançar algo que prejudique a métrica online alvo. Matematicamente, isso exige conhecer a distribuição condicional do efeito de tratamento online verdadeiro dado o efeito de eval offline observado. Como ilustra a Figura 2, fazer uma 'fatia' na distribuição conjunta dos efeitos offline observados e efeitos online reais em qualquer delta offline revela a distribuição condicional que diz quão provável é a mudança ajudar ou prejudicar usuários reais.

Aprender essa relação a partir de dados históricos esbarra imediatamente em dois desafios estruturais. Primeiro, é necessário um histórico de observações pareadas (efeito offline + efeito online) todas vindas da mesma relação subjacente — não se pode misturar experimentos heterogêneos nos quais uma melhora na eval acompanha melhora online em certos tipos de mudança mas apresenta relação distinta ou invertida em outros. Segundo, ambos os números são estimativas ruidosas, não valores exatos: notas offline sofrem erro amostral tanto pela amostragem aleatória de exemplos quanto pela avaliação via LLM-as-a-judge, enquanto efeitos online carregam erro amostral de usuários.

Para construir intuição sobre esses desafios e sobre o que acontece quando as premissas falham, o Spotify introduz um modelo de trabalho simplificado apoiado em quatro premissas explícitas: (1) um pool suficientemente grande e homogêneo de efeitos pareados offline e online, somado à permutabilidade (exchangeability) — mudanças futuras precisam pertencer à mesma classe e seguir a mesma relação subjacente; (2) os efeitos verdadeiros offline e online seguem uma distribuição normal bivariada; (3) os erros de medição têm média zero, variâncias conhecidas e são independentes entre intervenções; e (4) quaisquer erros introduzidos pelo uso de um LLM como juiz são independentes do braço de tratamento.

### Princípio e Regra

- **Mire a Distribuição Condicional do Efeito Online, Não uma Correlação Pontual:** Antes de autorizar deploys apenas por eval offline, declare e verifique explicitamente as quatro premissas do modelo de trabalho (homogeneidade/permutabilidade, distribuição conjunta dos efeitos, variâncias conhecidas de erro com média zero e erro do juiz independente do braço) necessárias para estimar P(efeito online real | efeito offline observado). *(Limitar a probabilidade de dano ao usuário exige uma distribuição condicional de incerteza calibrada; tratar um delta offline bruto como substituto determinístico esconde tanto ruído amostral quanto quebras estruturais de premissas.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Caixa de ferramentas padrão para qualidade em IA: evals offline, avaliações humanas, testes A/B online e pesquisas; mudanças típicas incluem um novo prompt ou outro LLM subjacente.
- Contraste de velocidade: evals offline levam horas (prompts amostrais fixos antes de usuários reais verem a mudança, geralmente com LLM-as-judges); testes A/B levam dias ou semanas (usuários reais aleatórios vs. versão antiga).
- Figura 1 mostra o fluxo sequencial idealizado (eval offline -> teste A/B para cada decisão); Figura 2 mostra a distribuição conjunta dos efeitos offline observados e online reais, cuja fatia em um delta offline dá a distribuição condicional do efeito online real.
- Paper complementar 'When Can You Ship on Evals Alone?' formaliza o limite de risco de lançar algo que prejudique a métrica online.
- Dois desafios de aprendizado: (1) observações pareadas offline/online vindas da mesma relação homogênea; (2) erro de medição tanto na eval offline (amostragem de exemplos + LLM-as-a-judge) quanto no efeito de tratamento online.
- Modelo simplificado assume: (1) pool grande e homogêneo + permutabilidade (exchangeability) com mudanças futuras; (2) efeitos verdadeiros offline/online com distribuição normal bivariada; (3) erros de medição com média zero, variâncias conhecidas e independentes entre intervenções; (4) erros do juiz LLM independentes do braço de tratamento.

**O que inferimos para engenharia:**
- A maioria dos times falha já no Passo 1 antes de qualquer conta estatística: nunca arquivam os deltas de eval offline e seus erros-padrão pareados a cada resultado histórico de teste A/B online em um registro estruturado.
- Como a variância do erro de medição precisa ser conhecida (ou estimada com precisão) em cada intervenção histórica, registrar apenas pontuações pontuais da eval sem tamanho amostral e variância por item inviabiliza a calibração posterior.

*O schema de registro pareado de experimentos abaixo é uma criação original ilustrando os campos exatos necessários para estimar o modelo de trabalho do Spotify.*

### Exemplo Prático (Exemplo Criado para Ensino): Schema de Registro Pareado Offline-Online para Modelagem de Surrogacy

- **Cenário:** Um time de busca com IA quer avaliar se sua eval offline de relevância poderá futuramente liberar ajustes de prompt sem esperar duas semanas por teste A/B.
- **Implementação:** Registre cada mudança histórica pareada com sua classe homogênea de mudança, delta offline + erro-padrão offline (amostragem de prompts e variância do juiz), delta online + erro-padrão online e metadados de juiz/modelo para estimar a distribuição condicional preservando a estrutura de erro.

```text
{
  "experiment_id": "exp-2026-104",
  "change_class": "prompt_instruction_refinement",
  "treatment_model": "llm-v4.2",
  "control_model": "llm-v4.2",
  "judge_model": "judge-v3.1",
  "offline_eval": {
    "delta": 0.042,
    "se": 0.011,
    "n_prompts": 1200,
    "judge_repeats": 3
  },
  "online_ab": {
    "metric": "7d_search_success_rate",
    "delta": 0.0085,
    "se": 0.0032,
    "n_users": 180000
  }
}
```

- **Resultado:** Em um trimestre de lançamentos pareados na mesma classe de mudança, o time passa a ter insumos limpos para testar homogeneidade, calcular o R² corrigido e derivar limiares com risco controlado.

### Como Aplicar Passo a Passo

1. Defina a métrica online alvo cujo risco de dano você quer limitar (ex.: retenção, conclusão de tarefa ou satisfação) e a eval offline exata proposta como substituta.
2. Registre observações pareadas (delta offline + variância offline, delta online + variância online) para cada mudança testada ou lançada em um catálogo dedicado.
3. Etiquete cada registro com sua classe de mudança (ex.: ajuste de prompt vs. mudança de retriever vs. troca de LLM base) e versão do modelo juiz para verificar permutabilidade e independência de braço.
4. Confirme que há observações históricas pareadas suficientes dentro de uma única classe homogênea antes de ajustar o modelo normal bivariado.

- **Onde usar:** Recursos maduros de IA com iterações recorrentes e homogêneas (ex.: refinamentos frequentes de prompt em um modelo base fixo) e plataforma consolidada de testes A/B online.
- **Quando evitar:** Recursos novos de IA (0-a-1) com poucas dezenas ou menos de experimentos online pareados, ou reformas arquiteturais em que relações passadas não têm permutabilidade plausível.
- **Verificação:** Inspecione o registro pareado de experimentos e confirme que 100% dos registros trazem tanto deltas pontuais quanto estimativas de variância/erro-padrão nos lados offline e online, além de tags de classe de mudança e modelo/juiz.

### Trade-Offs

- **Modelo de trabalho normal bivariado vs. limites livres de distribuição (não paramétricos)?** A normalidade bivariada entrega distribuições condicionais fechadas e gates mais estreitos e úteis, mas arrisca probabilidades de dano mal calibradas se os efeitos reais tiverem caudas pesadas ou assimetria.
- **Escopo estreito de classe de mudança vs. corpus amplo multi-recursos?** Restringir a uma classe de mudança (ex.: ajustes de prompt em uma superfície) protege a permutabilidade mas reduz o tamanho amostral e aumenta incerteza; agregar amplamente aumenta o N ao custo de quebrar a homogeneidade.

### Erros Comuns e Anti-Padrões

- Guardar apenas pontuações pontuais de eval offline sem erros-padrão de amostragem/juiz, inviabilizando a modelagem de erro de medição.
- Tratar 'alinhamento direcional em 5 lançamentos passados' como prova de risco online limitado sem estimar a distribuição condicional do efeito.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluation-methodology): Formaliza o elo entre evals offline e métricas online no Cap. 3 de AIE por meio de um modelo condicional normal bivariado e requisitos explícitos de permutabilidade.

---

## 2. Atenuação por Erro de Medição: Por Que o Ruído Esconde Boas Correlações Offline-Online

- **Seção original:** The importance of handling measurement error correctly
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/spotify-ship-on-offline-evals#measurement-error-attenuation-and-deattenuation

> **Em linguagem simples:** Como tanto notas de eval offline quanto resultados de testes A/B online são estimativas ruidosas, calcular um R² ingênuo entre eles subestima sistematicamente a relação verdadeira — fazendo um forte R² real de 60% parecer desanimadores 24% se você não corrigir o erro de medição com métodos meta-analíticos.

### Teoria Completa e Raciocínio

Sob o modelo de trabalho simplificado do Spotify, uma vez estimada a relação conjunta, a distribuição condicional do efeito online verdadeiro dado o efeito offline observado fica completamente especificada. O parâmetro central que determina o poder decisório é a correlação ao quadrado R² (de 0% a 100%), que indica aproximadamente quanto da variação nos resultados online a eval explica. Um R² alto significa que observar a eval reduz fortemente a incerteza sobre o impacto real; um R² baixo significa que resta incerteza substancial, independentemente de quão precisamente você meça a eval.

Aqui surge uma armadilha estatística sutil que derruba times já na etapa inicial de viabilidade: o viés de atenuação por erro de medição. Como tanto o delta offline observado (ruidoso pela amostragem de prompts e variabilidade do juiz LLM) quanto o efeito de tratamento online observado (ruidoso pela variância amostral de usuários no teste A/B) contêm erro de medição, calcular um R² ingênuo sobre os pares observados dilui a relação real. O ruído nos dois eixos espalha a nuvem de pontos e puxa sistematicamente o R² observado para baixo.

O paper do Spotify ilustra a magnitude dessa distorção com um exemplo marcante: um estimador ingênuo aponta um R² de apenas 24%, sugerindo que a eval offline seria um substituto fraco — quando a correlação ao quadrado verdadeira é na verdade de 60%. Times que confiam em gráficos de dispersão ingênuos ou R² bruto correm o risco de descartar prematuramente evals realmente preditivas apenas porque seus testes A/B históricos e suítes offline tinham ruído amostral realista.

Sob as premissas do modelo de trabalho (erros de média zero e variâncias conhecidas), o Spotify resolve a atenuação com métodos meta-analíticos clássicos. Ao modelar explicitamente as variâncias conhecidas de erro amostral offline e online separadamente da matriz de covariância dos efeitos latentes verdadeiros, estimadores meta-analíticos descontam o ruído de medição e recuperam a força real da relação subjacente.

### Princípio e Regra

- **Separe a Covariância do Efeito Real da Variância de Erro de Medição:** Nunca calcule R² de Pearson ingênuo sobre deltas observados brutos offline/online para julgar o poder preditivo de uma eval; aplique sempre um ajuste meta-analítico / de erros nas variáveis usando os erros-padrão de cada experimento. *(Ruído de medição nos dois eixos atenua estritamente o R² ingênuo (ex.: 60% -> 24%), provocando rejeições falsas de bons substitutos e gates mal calibrados.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Versão curta: se ignorarmos o ruído, uma relação forte offline-online pode parecer fraca.
- O R² (correlação ao quadrado, de 0% a 100%) determina quanta incerteza resta no efeito online após observar a eval; R² baixo deixa incerteza substancial independentemente da precisão com que medimos a eval.
- Exemplo de trabalho do paper: estimador ingênuo indica R² = 24%, enquanto o valor verdadeiro é 60%.
- O estimador ingênuo de correlação ao quadrado sofre atenuação por erros de medição porque o ruído nas duas medidas dilui a correlação observada.
- Isso importa já na etapa inicial de viabilidade, ao avaliar se evals offline podem servir como bons substitutos para resultados de testes A/B.
- Sob o modelo de trabalho, métodos meta-analíticos clássicos modelam a estrutura de erro e ajustam os erros de medição ao estimar a relação subjacente.

**O que inferimos para engenharia:**
- Mesmo após corrigir o R² latente verdadeiro para 60%, uma eval offline futura muito ruidosa ainda produz um intervalo preditivo condicional mais largo — logo, reduzir variância amostral/do juiz na eval ainda melhora o gate em tempo real até o teto imposto pelo R² verdadeiro.
- Times com testes A/B online de baixo poder estatístico (erros-padrão online altos) sofrem a maior atenuação no R² ingênuo, frequentemente confundindo falta de poder no A/B com 'eval offline ruim'.

*O trecho meta-analítico bivariado abaixo é uma implementação pedagógica original ilustrando como subtrair variâncias conhecidas de medição recupera o R² verdadeiro a partir de estimativas pareadas ruidosas.*

### Exemplo Prático (Exemplo Criado para Ensino): Desatenuação por Método dos Momentos do R² Offline-Online

- **Cenário:** Um time de experimentação plota 40 experimentos pareados de ajuste de prompt e encontra um R² ingênuo de 0,24, prestes a cancelar o investimento em sua suíte de eval offline.
- **Implementação:** Subtraia as médias das variâncias conhecidas de erro de medição offline e online das variâncias amostrais observadas (ideia central da meta-análise bivariada de efeitos aleatórios / REML) antes de calcular a correlação latente.

```text
import numpy as np

# Paired historical observations: x_hat (offline), y_hat (online), known SEs
def estimate_deattenuated_r2(x_hat, x_se, y_hat, y_se):
    cov_obs = np.cov(x_hat, y_hat, ddof=1)
    var_x_obs, var_y_obs, cov_xy = cov_obs[0, 0], cov_obs[1, 1], cov_obs[0, 1]
    naive_r2 = (cov_xy ** 2) / (var_x_obs * var_y_obs)

    # Subtract average measurement-error variance (independent zero-mean errors)
    var_x_true = max(var_x_obs - np.mean(np.square(x_se)), 1e-12)
    var_y_true = max(var_y_obs - np.mean(np.square(y_se)), 1e-12)
    true_r2 = min((cov_xy ** 2) / (var_x_true * var_y_true), 1.0)
    return naive_r2, true_r2
# In Spotify's paper example: naive_r2 ~= 0.24 while true_r2 ~= 0.60
# Production code should fit bivariate REML meta-analysis with confidence bounds.
```

- **Resultado:** O time descobre que a eval realmente explica ~60% da variância online verdadeira (mascarada por ruído do A/B e do juiz), justificando reduzir a variância da eval em vez de abandonar um ótimo substituto.

### Como Aplicar Passo a Passo

1. Calcule tanto o erro-padrão offline (incorporando amostragem de prompts e estocasticidade do juiz) quanto o erro-padrão do teste A/B online para cada experimento histórico pareado.
2. Ajuste uma meta-análise bivariada de efeitos aleatórios (ex.: REML) em vez de mínimos quadrados ordinários ou correlação de Pearson ingênua.
3. Reporte tanto o R² ingênuo quanto o R² latente corrigido com intervalos de confiança para que os stakeholders vejam quanto da fraqueza aparente vinha de ruído vs. desalinhamento real.
4. Se o R² verdadeiro for alto mas o ruído observado for grande, invista em reduzir a variância da eval offline (conjuntos maiores, redução de variância, média de múltiplas passagens do juiz) antes de recalcular a eficiência do gate.

- **Onde usar:** Estudos iniciais de validação de métricas substitutas, revisões trimestrais de calibração de evals e qualquer meta-análise correlacionando benchmarks offline ruidosos com resultados A/B online ruidosos.
- **Quando evitar:** Quando as variâncias de erro de medição estão sistematicamente mal estimadas ou correlacionadas entre os lados offline e online (ex.: vazamento de dados compartilhado), o que pode supercorrigir o R² acima da verdade.
- **Verificação:** Rode uma simulação sintética de Monte Carlo com R² verdadeiro conhecido = 0,60 e erros-padrão realistas offline/online, confirmando que seu estimador meta-analítico recupera ~0,60 enquanto o R² ingênuo cai para ~0,24.

### Trade-Offs

- **R² ingênuo vs. R² corrigido por meta-análise?** O R² ingênuo é trivial de calcular em uma linha mas sistematicamente enviesado para baixo sob ruído; a estimação meta-analítica remove a atenuação, porém exige erros-padrão confiáveis por experimento e amostras pareadas maiores para evitar estimativas instáveis.
- **Investir em conjuntos de eval maiores vs. redesenhar a rubrica da eval?** Se o R² corrigido já for alto (ex.: 60%+) e só o ingênuo for baixo (24%), conjuntos maiores e redução de variância compensam; se o R² verdadeiro for baixo, nenhuma precisão offline elimina a incerteza online — é preciso redesenhar o que a eval mede.

### Erros Comuns e Anti-Padrões

- Descartar uma suíte de eval offline promissora ao ver um R² bruto de ~0,20–0,25 sem verificar se testes A/B ruidosos atenuaram uma relação subjacente forte.
- Assumir que deixar a eval offline 10× mais precisa (variância offline zero) elimina o risco online quando o R² verdadeiro é intrinsecamente baixo.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluation-methodology): Adiciona atenuação por erros nas variáveis e correção meta-analítica de R² aos fluxos de correlação de avaliação do Cap. 3 de AIE.
- **[extends] anthropic-infra-noise-coding-evals** (resource-config-variance): Complementa o achado do ART-13 de que ruído de infraestrutura perturba notas offline ao mostrar como ruído offline + online atenua matematicamente o R² observado entre offline e online.

---

## 3. Construindo um Gate de Decisão em Três Regiões: Matar / Teste A/B / Lançar

- **Seção original:** Constructing a decision gate
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/spotify-ship-on-offline-evals#surrogacy-calibrated-decision-gate

> **Em linguagem simples:** Quando a correlação offline-online não é perfeita (R² < 1), um corte simples de 'lançar se positivo' falha em limitar o risco; é preciso construir um gate de três regiões (Matar, Teste A/B, Lançar) cujos limiares avançam para as caudas extremas quanto mais fraca for a relação.

### Teoria Completa e Raciocínio

Assumindo que as premissas do modelo de trabalho valem e que a distribuição condicional do efeito online verdadeiro dado o efeito offline observado foi estimada, o time pode traduzir essa distribuição em um gate operacional de decisão. Em vez de uma decisão binária simples de lançar ou não, o gate é construído para limitar dois riscos simétricos: (1) lançar uma mudança que na verdade prejudica a métrica online e (2) matar (deixar de lançar) uma mudança que na verdade melhoraria a métrica online.

A consequência estatística crucial da surrogacy imperfeita é que, a menos que R² = 1 (substituição perfeita), sempre existirão casos em que um efeito positivo na eval offline corresponde a um efeito negativo online, e vice-versa. Tomar decisões de deploy ou descarte com base em deltas offline fracamente positivos ou negativos viola, portanto, as garantias de risco desejadas — mesmo que o delta offline seja estatisticamente significativo contra zero.

Por isso, os limiares superior (Lançar) e inferior (Matar) precisam depender diretamente da força da relação substituta. Se a surrogacy for perfeita (R² = 1), pode-se testar diretamente na eval offline com os níveis usuais de significância e obter garantias correspondentes para o efeito online. Quanto mais fraca a relação, porém, mais forte precisa ser a evidência da eval offline antes de tomar uma decisão sem A/B.

As Figuras 3 e 4 tornam essa geometria operacional concreta. A Figura 4 ilustra o gate de três caminhos: deltas offline suficientemente positivos seguem direto para Lançar, suficientemente negativos seguem para Matar e casos intermediários vão para um teste A/B online. A Figura 3 compara lado a lado duas distribuições do delta offline observado: em uma 'Relação forte (mais decisões apenas por eval)', os limiares tracejados de Matar e Lançar ficam mais próximos do centro, permitindo pular o A/B em uma parcela relevante; já em uma 'Relação fraca (quase tudo vai para teste A/B)', os limiares recuam para as caudas extremas e quase todas as mudanças acabam passando por teste A/B.

### Princípio e Regra

- **Use um Gate de Três Regiões Calibrado por Surrogacy, Nunca um Corte Binário no Zero:** Calcule limiares explícitos de Matar e Lançar a partir do risco condicional de cauda P(online < 0 | offline = x) <= alpha_ship e P(online > 0 | offline = x) <= alpha_kill, enviando todo delta intermediário para teste A/B online. *(Significância estatística na métrica offline limita apenas o ruído amostral offline — não a incerteza online residual que permanece sempre que R² < 1.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Usando a distribuição condicional do efeito online real dado o efeito offline observado, constrói-se um gate que limita tanto lançar algo prejudicial quanto matar algo que melhoraria a métrica online.
- A menos que a correlação ao quadrado R² = 1, efeitos offline positivos podem corresponder a efeitos online negativos e vice-versa; decidir por efeitos fracamente positivos ou negativos não cumpre as garantias de risco.
- Os limiares de lançar e matar precisam depender da força da relação substituta: surrogacy perfeita permite testar com significância usual na eval offline, enquanto relações mais fracas exigem evidência offline mais forte.
- Figura 3 (inspecionada): compara 'Strong relationship (more eval-only decisions)' com caudas maiores de KILL (vermelho) e SHIP (verde) contra 'Weak relationship (nearly everything routes to A/B testing)', onde os limiares recuam às extremidades deixando quase toda a massa em A/B TEST (cinza).
- Figura 4: o gate de decisão de 3 caminhos baseado em eval offline (suficientemente positivo -> Lançar, suficientemente negativo -> Matar, faixa intermediária -> Teste A/B).

**O que inferimos para engenharia:**
- Antes de colocar um gate em operação, times devem simular o 'rendimento de desvio' (% de candidatos históricos caindo em Lançar ou Matar): se a baixa surrogacy mandar 92% das mudanças para o teste A/B de qualquer forma, manter a maquinaria estatística custa mais do que simplesmente rodar testes A/B.
- Orçamentos de risco podem ser assimétricos na prática (ex.: alpha_ship mais rígido de 1% contra prejudicar usuários vs. alpha_kill de 10% contra perder um ganho), deslocando o limiar de Lançar mais para a extremidade que o de Matar.

*O avaliador condicional de gate por probabilidade de cauda abaixo é uma criação original mostrando como parâmetros condicionais normais bivariados transformam R² e tolerâncias de risco em roteamento exato Matar/A/B/Lançar.*

### Exemplo Prático (Exemplo Criado para Ensino): Função de Gate Matar / Teste A/B / Lançar com Risco Limitado

- **Cenário:** Dado um modelo normal bivariado calibrado para refinamentos de prompt (R² verdadeiro = 0,60), roteie uma mudança candidata com delta offline observado x_hat e erro-padrão offline s_x.
- **Implementação:** Calcule a média e o desvio-padrão condicionais do efeito online real dado x_hat (incorporando tanto a variância residual de surrogacy 1 - R² quanto o erro offline s_x² do candidato) e verifique se o risco de dano ou de descarte indevido fica abaixo de alpha_ship ou alpha_kill.

```text
from math import erf, sqrt

def norm_cdf(z):
    return 0.5 * (1.0 + erf(z / sqrt(2.0)))

def route_decision(x_hat, s_x, mu_x, mu_y, var_x, var_y, cov_xy,
                   alpha_ship=0.05, alpha_kill=0.05):
    # Total variance of observed offline delta = true var_x + measurement var s_x^2
    var_x_obs = var_x + s_x ** 2
    slope = cov_xy / var_x_obs
    cond_mean_y = mu_y + slope * (x_hat - mu_x)
    cond_var_y = max(var_y - (cov_xy ** 2) / var_x_obs, 1e-12)
    cond_sd_y = sqrt(cond_var_y)

    p_harm = norm_cdf((0.0 - cond_mean_y) / cond_sd_y)       # P(true_online < 0 | x_hat)
    p_gain = 1.0 - p_harm                                    # P(true_online > 0 | x_hat)

    if p_harm <= alpha_ship:
        return "SHIP"        # Bounded risk of online harm
    if p_gain <= alpha_kill:
        return "KILL"        # Bounded risk of killing a winner
    return "AB_TEST"         # Middle uncertainty zone -> run online A/B test
```

- **Resultado:** Todo delta offline fraco ou ruidoso vai automaticamente para teste A/B; apenas deltas extremos e de alta precisão sob forte surrogacy se qualificam para Lançar ou Matar sem A/B.

### Como Aplicar Passo a Passo

1. Combine previamente tolerâncias máximas explícitas de risco tanto para lançamentos prejudiciais (alpha_ship) quanto para ganhos descartados indevidamente (alpha_kill).
2. Derive os limiares offline de Matar e Lançar a partir da distribuição condicional corrigida — nunca de uma regra arbitrária de +1% ou p < 0,05 offline.
3. Faça backtest do gate sobre experimentos históricos pareados para medir o rendimento de desvio (% Lançar, % Matar, % Teste A/B) e validar se o ganho de velocidade compensa a complexidade.
4. Integre o roteamento de três caminhos ao CI/plataforma de experimentação para que mudanças na faixa central entrem automaticamente em teste A/B em vez de depender de avaliação subjetiva.

- **Onde usar:** Pipelines de iteração de IA de alta velocidade onde a surrogacy comprovada é forte e candidatos suficientes caem nas caudas de Lançar/Matar para economizar capacidade real de testes A/B.
- **Quando evitar:** Regimes de baixa surrogacy (como o painel direito da Figura 3) onde os limiares ficam tão distantes que quase tudo vai para A/B de qualquer maneira, ou lançamentos críticos onde risco por premissa é inaceitável.
- **Verificação:** Verifique em experimentos históricos pareados retidos (held-out) se a taxa empírica de lançamentos prejudiciais dentro da região SHIP fica igual ou abaixo de alpha_ship, e confira a fração que efetivamente dispensa teste A/B.

### Trade-Offs

- **Limite rígido de dano (alpha_ship baixo) vs. alta taxa de decisões sem A/B?** Garantias mais rígidas contra dano empurram o limiar de Lançar mais para a cauda direita, reduzindo diretamente a fração de mudanças que podem pular o teste A/B — especialmente com R² moderado.
- **Usar evals offline como pré-filtro rápido ('funil') vs. substituto de A/B ('bifurcação')?** Usar evals offline para descartar rascunhos claramente ruins antes do A/B (um funil) captura enormes ganhos de velocidade com risco muito menor de prejudicar usuários do que pular testes A/B em lançamentos.

### Erros Comuns e Anti-Padrões

- Lançar toda mudança com p < 0,05 em uma eval offline como se significância estatística offline garantisse segurança online quando R² < 1.
- Usar cortes fixos hardcoded de delta offline (ex.: '+2% = lança') sem calibrá-los à força da relação offline-online e à variância da eval.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluate-ai-systems): Traduz os pipelines de avaliação offline do Cap. 4 de AIE em um gate formal de três regiões (Matar/A/B/Lançar) calibrado pela força da surrogacy.

---

## 4. Dois Inimigos Silenciosos de Gates de Eval: Agregação com Paradoxo de Simpson e Viés de Juiz Dependente do Braço

- **Seção original:** Questioning the assumptions: Homogeneous dataset & Bias from LLMs as judges
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/spotify-ship-on-offline-evals#corpus-homogeneity-and-arm-dependent-judge-bias

> **Em linguagem simples:** Mesmo um gate estatisticamente sofisticado desmorona se você agregar classes diferentes de experimentos (criando correlação ilusória via paradoxo de Simpson) ou se seu juiz LLM tiver viés dependente do braço — como favorecer sua própria família de modelos durante trocas de LLM — o que pode literalmente fazer um modelo pior parecer melhor.

### Teoria Completa e Raciocínio

A primeira grande quebra de premissa atinge o próprio corpus histórico: a homogeneidade. Suponha que uma organização combine experimentos pareados de dois programas de experimentação ou classes distintas de mudanças cujas relações offline-online diferem. Agregá-los dispara um efeito clássico tipo paradoxo de Simpson. Como mostra diretamente a Figura 5, a Classe A (pontos verdes, canto inferior esquerdo) e a Classe B (pontos azuis, canto superior direito) repousam cada uma sobre linhas horizontais perfeitamente planas — ou seja, a eval offline tem inclinação preditiva zero dentro de cada classe. Ainda assim, quando agregadas, a linha pontilhada de 'Tendência agregada' sobe fortemente atravessando os dois grupos, enganando estimadores ingênuos a reportar forte surrogacy onde não existe relação alguma dentro de nenhuma classe real.

Inspecionar a relação separadamente dentro de cada classe de mudança é a defesa natural, mas o Spotify aponta dois obstáculos duros: o erro de medição torna a inspeção intraclasse ruidosa e difícil de verificar em subconjuntos menores, e manter um corpus histórico limpo e homogêneo espelha exatamente a dificuldade de manter um prior bayesiano histórico (como discutido no post do Spotify 'Why Spotify Is Not Using Bayesian A/B Testing'). Em ambos os casos, a validade das decisões depende inteiramente da qualidade de um acervo histórico difícil de avaliar e manter.

A segunda grande quebra de premissa vem do viés de LLMs como juízes (LLM-as-a-judge), amplamente usados para avaliar respostas em texto livre. Citando Ye et al. (2025) sobre formas sistemáticas de viés de juízes, o Spotify traça a distinção exata que rege a validade decisória: a questão decisiva NÃO é se o juiz é enviesado em geral, mas se o viés depende do braço de tratamento. Quando o viés do juiz é independente do braço (constante entre controle e tratamento), não há problema para estimar o efeito de tratamento porque o deslocamento se cancela ao calcular a diferença entre tratamento e controle. Já quando o viés depende do braço, ele corrompe drasticamente tanto o efeito observado quanto a força estimada da relação offline-online — podendo inclusive inverter o sinal, fazendo uma versão pior parecer melhor.

O viés dependente do braço é muito mais comum na engenharia de sistemas agênticos do que os times supõem. Há evidências crescentes de que juízes LLM favorecem suas próprias gerações (autopreferência) — embora o Spotify destaque que Chen et al. (2025) mostram que a autopreferência aparente pode refletir em parte diferenças genuínas de qualidade de saída, e não apenas viés puro. Como comparar e trocar o LLM subjacente que alimenta um agente é rotina no desenvolvimento de sistemas agênticos, esse viés tende a ser disseminado na prática e compromete diretamente a validade de gates baseados em evals offline.

### Princípio e Regra

- **Estratifique por Classe de Mudança e Isole Viés de Juiz Dependente do Braço:** Nunca agregue tipos heterogêneos de experimentos em uma única estimativa de surrogacy, e audite todo juiz LLM especificamente para viés dependente do braço de tratamento (como autopreferência ou assimetria de estilo/tamanho em trocas de modelo) contra âncoras rotuladas por humanos. *(Agregar classes distintas fabrica R² alto a partir de grupos sem correlação (paradoxo de Simpson), enquanto viés dependente do braço não se cancela na diferença tratamento menos controle e pode inverter decisões de lançamento.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Agregar experimentos de classes diferentes de mudanças com relações offline-online distintas gera efeitos tipo paradoxo de Simpson: uma forte tendência aparece nos dados agregados mesmo sem relação dentro de nenhuma classe individual.
- Figura 5 (inspecionada): Classe A (verde, inferior esquerda, inclinação zero) e Classe B (azul, superior direita, inclinação zero) produzem uma linha pontilhada de tendência agregada fortemente crescente quando combinadas.
- Inspecionar dentro de classes individuais fica mais difícil por causa do erro de medição; paralelo direto à dificuldade de manter um prior bayesiano histórico (citando o post do Spotify sobre testes A/B bayesianos).
- Cita Ye et al. (2025) sobre investigação sistemática de formas de viés de juízes LLM.
- Dois casos de viés do juiz: (1) viés independente do braço se cancela na diferença tratamento menos controle (não prejudica a estimação do efeito); (2) viés dependente do braço distorce drasticamente o efeito observado e a relação offline-online, podendo até inverter o sinal (fazendo uma versão pior parecer melhor).
- Regra-chave: a distinção importante não é se o juiz é enviesado, mas se o viés depende do braço de tratamento.
- Juízes LLM podem favorecer suas próprias gerações (autopreferência); cita Chen et al. (2025) mostrando que autopreferência aparente pode refletir parcialmente diferenças genuínas de qualidade de saída, não só viés.
- Como comparar e trocar LLMs subjacentes é comum ao desenvolver sistemas agênticos, o viés dependente do braço tende a ser generalizado e compromete a validade do gate de eval offline.

**O que inferimos para engenharia:**
- Sempre que um experimento trocar o modelo base (ex.: Família A -> Família B), usar um único juiz de qualquer uma das duas famílias sem checagem diferencial calibrada por humanos desqualifica automaticamente o deploy apenas por eval.
- Um diagnóstico prático para viés dependente do braço é medir o resíduo (nota_juiz - nota_humana) separadamente nas saídas de tratamento vs. controle: uma diferença não nula entre esses dois resíduos comprova diretamente viés dependente do braço, separando ganho genuíno de qualidade (Chen et al. 2025) de favoritismo do juiz.

*O script de auditoria pré-gate com duas checagens abaixo é uma criação original operacionalizando a estratificação de homogeneidade e o teste diferencial de viés por braço contra rótulos humanos.*

### Exemplo Prático (Exemplo Criado para Ensino): Diagnóstico de Paradoxo de Simpson e Viés de Juiz Dependente do Braço

- **Cenário:** Antes de confiar em um gate offline para aprovar a troca do Modelo A para o Modelo B, um time de IA verifica (1) se a surrogacy histórica se sustenta dentro da classe 'model_swap' isolada e (2) se o juiz da família do Modelo B tem viés dependente do braço frente a avaliações humanas cegas.
- **Implementação:** Compare inclinações agregadas vs. intraclasse para flagrar paradoxo de Simpson e calcule a diferença de resíduos entre notas do juiz e notas humanas cegas nos braços de tratamento vs. controle para isolar viés dependente do braço de diferenças reais de qualidade.

```text
import numpy as np

# 1) Arm-dependent bias check: separate true quality delta from judge favoritism
def arm_dependent_bias(judge_ctrl, human_ctrl, judge_trt, human_trt):
    # Residual = judge error on each arm
    err_ctrl = np.mean(judge_ctrl - human_ctrl)   # arm-independent part if equal
    err_trt  = np.mean(judge_trt  - human_trt)
    differential_bias = err_trt - err_ctrl        # MUST be ~0 for valid delta
    true_human_delta  = np.mean(human_trt - human_ctrl)
    judge_delta       = np.mean(judge_trt - judge_ctrl)
    sign_flipped = (judge_delta * true_human_delta) < 0
    return {
        "err_ctrl": round(err_ctrl, 4),
        "err_trt": round(err_trt, 4),
        "arm_dependent_bias": round(differential_bias, 4),
        "sign_flipped": sign_flipped,
    }
# 2) Homogeneity guard: require de-attenuated R^2 inside each change_class >= target
#    NEVER approve a gate solely from a pooled cross-class regression line!
```

- **Resultado:** Captura tanto surrogacy ilusória entre classes quanto viés de autopreferência capaz de inverter sinais antes que uma troca de modelo chegue sem proteção aos usuários.

### Como Aplicar Passo a Passo

1. Particione seu arquivo histórico pareado por classe de mudança (ex.: edições de prompt, ajuste de retrieval, mudanças de ferramentas, trocas de modelo base) e calcule a surrogacy separadamente por classe.
2. Compare as inclinações intraclasse com a inclinação agregada; se o R² agregado superar muito o R² intraclasse, interrompa e separe o gate — há um artefato de paradoxo de Simpson.
3. Em uma amostra rotulada por humanos de forma cega cobrindo controle e tratamento, calcule o erro residual do juiz por braço (`juiz - humano`) e valide que a diferença entre braços está estatisticamente próxima de zero.
4. Em trocas de LLM base em sistemas agênticos, prefira painéis de juízes de famílias cruzadas ou teste A/B online obrigatório em vez de confiar em um juiz da mesma família para liberar o limiar de Lançar.

- **Onde usar:** Qualquer revisão de calibração de evals que abranja múltiplos times/programas de produto e toda comparação com LLM-as-a-judge envolvendo famílias de modelos diferentes, perfis de verbosidade ou scaffolds agênticos.
- **Quando evitar:** Não confunda um deslocamento constante entre notas do juiz e notas humanas (viés independente do braço) com um bloqueio fatal para deltas relativos A-vs-B caso os erros residuais sejam comprovadamente idênticos nos dois braços.
- **Verificação:** Confirme que o R² intraclasse atinge a meta de surrogacy para a classe exata de mudança sob o gate e verifique se `|média(juiz - humano)_trt - média(juiz - humano)_ctrl|` está dentro da tolerância em uma fatia auditada de forma cega por humanos.

### Trade-Offs

- **Juiz LLM único barato vs. painel multi-família + checagens humanas de viés?** Um juiz único é rápido e barato em iterações de prompt no mesmo modelo onde o viés tende a ser independente do braço, mas fica perigoso em trocas de modelo; juízes de famílias cruzadas e checagens humanas cegas adicionam custo/latência, porém evitam autopreferência que inverte sinais.
- **Estratificação estrita por classe vs. conjunto de calibração agregado maior?** A estratificação estrita protege contra o paradoxo de Simpson mas reduz o tamanho amostral por classe (ampliando incerteza do erro de medição); agregar reduz variância apenas se houver evidência de domínio de que as classes compartilham o mesmo mecanismo offline-online.

### Erros Comuns e Anti-Padrões

- Calcular um único R² offline-online para toda a empresa misturando programas de IA totalmente diferentes (busca, recomendação, chat) e aplicar um limiar único de lançamento.
- Usar o Modelo X como juiz LLM para provar que o Modelo X vence o Modelo Y sem verificar viés diferencial dependente do braço contra rótulos humanos cegos.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluation-methodology): Afia a discussão do Cap. 3 de AIE sobre vieses de LLM-as-a-judge (citando Ye et al. 2025 e Chen et al. 2025) ao isolar o viés dependente do braço — não o viés genérico — como o modo de falha exato que quebra decisões A-vs-B.
- **[extends] shopify-sidekick-llm-judge-curation** (judge-curation-and-alignment): Estende o fluxo de curadoria de juízes do ART-12 adicionando o requisito explícito de independência de braço sempre que juízes conduzirem gates de deploy tratamento vs. controle.

---

## 5. Censura Pós-Deploy, Pools de Auditoria Aleatória e o Veredito de Produção do Spotify

- **Seção original:** What happens once we deploy the gate? & So, when can we ship based on offline evals alone?
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/spotify-ship-on-offline-evals#post-deployment-drift-audits-and-production-verdict

> **Em linguagem simples:** No instante em que você liga um gate offline, para de rodar testes A/B nas decisões de Lançar e Matar — ficando cego para drift justamente nas regiões onde o gate age. Adicionar um pool de auditoria A/B aleatória devolve visibilidade ao custo de eficiência, razão pela qual o Spotify segue pareando evals offline com experimentos online em produção.

### Teoria Completa e Raciocínio

Mesmo que um time valide homogeneidade, corrija o erro de medição e verifique independência de braço no juiz sobre dados históricos, a permutabilidade é apenas uma fotografia no tempo. Conforme o produto amadurece, usuários se adaptam e modelos evoluem, a surrogacy pode ficar mais forte, enfraquecer ou desaparecer por completo (drift). Contudo, colocar o gate em produção cria um paradoxo perverso de censura pós-deploy: assim que mudanças nas regiões de Lançar e Matar pulam o teste A/B, o time continua vendo seus efeitos offline mas perde todo ground truth online exatamente nas regiões onde o gate decide sozinho. Embora experimentos da faixa central ainda passem por A/B, observar o meio não informa se a relação sofreu drift nas caudas de Lançar e Matar.

A Figura 6 ilustra o remédio operacional proposto pelo Spotify: introduzir um Pool de Auditoria Aleatória (Random Audit Pool). O sistema seleciona aleatoriamente uma pequena proporção dos experimentos que seriam lançados ou descartados diretamente e ainda assim executa um teste A/B online para eles. Essa auditoria devolve observações pareadas em todas as regiões de decisão, permitindo validar continuamente o gate, detectar drift e atualizar limiares quando necessário. O trade-off inevitável é menor eficiência: cada decisão auditada volta a consumir tempo e tráfego de teste A/B, reduzindo o número de decisões tomadas sem A/B.

Reunindo todos os pontos, Schultzberg entrega um veredito franco sobre quando se pode lançar apenas por evals offline: em princípio, sim — desde que você aceite premissas fortes e acredite que elas se sustentam —, mas na prática a régua é altíssima e exige reavaliação contínua. Três barreiras práticas se acumulam: (1) construir e manter um corpus limpo e homogêneo é difícil no início e ainda mais difícil com o tempo, já que o desenvolvimento normal de produto traz retornos decrescentes e mudanças de distribuição; (2) relaxar premissas distribucionais fortes (como normalidade bivariada) em busca de regras mais robustas custa eficiência — com surrogacy fraca e limiares conservadores, pouquíssimas mudanças se qualificam e o ganho de velocidade deixa de compensar; e (3) caracterizar com confiabilidade erros e vieses de juízes LLM enquanto se monitora drift continua desafiador.

Por isso, na prática de produção do Spotify, evals offline são usadas extensivamente para iterar rápido em recursos de IA generativa e LLMs, mas continuam pareadas com experimentos online. Esse pareamento permite não só gerenciar os riscos críticos, mas também avaliar e otimizar resultados de prazo mais longo que evals offline podem não capturar adequadamente. O artigo fecha com sua distinção definitiva: testes A/B permitem limitar riscos por design, enquanto evals offline só oferecem garantias comparáveis mediante premissas adicionais sobre a relação entre resultados offline e online — premissas difíceis de validar e manter na prática.

### Princípio e Regra

- **Pareie Evals Offline Rápidas com Experimentos Online; Audite Continuamente Qualquer Gate:** Trate evals offline por padrão como camada rápida de iteração e pré-filtro pareada com testes A/B online; se implantar um gate de Lançar/Matar apenas por eval, torne permanente um pool aleatório de auditoria A/B nas caudas de Lançar e Matar com checagens periódicas de drift. *(Sem auditorias aleatórias nas caudas, um gate autônomo destrói justamente o feedback de ground truth necessário para detectar drift de surrogacy, e evals offline sozinhas continuam cegas a resultados de longo prazo.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A permutabilidade entre experimentos históricos e futuros é apenas uma fotografia no tempo; a surrogacy pode ficar mais forte, mais fraca ou desaparecer (drift).
- Censura pós-deploy: ao implantar o gate, paramos de rodar testes A/B nas regiões de Lançar e Matar, perdendo ground truth online exatamente onde o gate decide; testes A/B na região central não detectam drift nas regiões de Lançar e Matar.
- Figura 6: gate de decisão com pool de auditoria aleatória — selecionar aleatoriamente uma pequena proporção das decisões de Lançar ou Matar para ainda rodar teste A/B, validando o gate, detectando drift e atualizando limiares, ao custo de menos decisões sem A/B.
- Três barreiras práticas: (1) construir e manter um corpus limpo é difícil e piora com retornos decrescentes e mudanças de produto; (2) relaxar premissas distribucionais fortes aumenta robustez ao custo de eficiência até pouquíssimas mudanças se qualificarem; (3) caracterizar erros e vieses de juízes LLM monitorando drift segue difícil.
- Prática real do Spotify: usa evals offline extensivamente para iterar em recursos de IA generativa/LLM, mas segue pareando-as com experimentos online para gerenciar riscos e otimizar resultados de longo prazo que evals offline podem não capturar.
- Distinção final: testes A/B limitam riscos por design, enquanto evals offline só oferecem garantias comparáveis via premissas adicionais difíceis de validar e manter na prática.

**O que inferimos para engenharia:**
- A Lei de Goodhart acelera o drift de surrogacy assim que times otimizam diretamente contra uma eval offline ligada a um gate de deploy: ao subir a nota da rubrica offline, os deltas offline seguem subindo enquanto o impacto online real achata (retornos decrescentes), tornando a auditoria aleatória indispensável justamente quando o gate parece 'mais bem-sucedido'.
- Mesmo uma taxa de auditoria aleatória de 10%–20% nas decisões de Lançar só entrega poder estatístico real para detectar drift se o time fizer dezenas de lançamentos por trimestre na mesma classe; times de baixa frequência nunca acumularão pares de auditoria suficientes antes que o dano se acumule.

*A política de ciclo de vida gate-mais-auditoria abaixo é um blueprint original operacionalizando o pool de auditoria aleatória da Figura 6 com gatilhos explícitos de drift e retorno automático ao teste A/B pareado.*

### Exemplo Prático (Exemplo Criado para Ensino): Política de Gate Offline em Produção com Auditoria Aleatória de Cauda e Disjuntor de Drift

- **Cenário:** Um time de assistente de IA de alto volume implanta um gate calibrado por surrogacy para refinamentos de prompt e precisa de proteção automática contra drift silencioso.
- **Implementação:** Intercepte uma fração aleatória fixa (ex.: 15%) dos candidatos de SHIP e KILL para testes A/B online completos, reajuste o R² corrigido em janela móvel e acione um disjuntor de volta ao teste A/B obrigatório sempre que o dano auditado na cauda exceder alpha_ship ou o R² móvel cair abaixo do piso de eficiência.

```text
GATE_POLICY (change_class = 'prompt_refinement_v2'):
  1. Pre-check : same base LLM + arm-independent judge audit passed
  2. Route     : compute conditional tail risks (p_harm, p_gain)
     - if p_harm <= 0.05  -> candidate = SHIP
     - if p_gain <= 0.05  -> candidate = KILL
     - else               -> route = AB_TEST
  3. Audit Hook (Figure 6):
     - if candidate in {SHIP, KILL} and rand() < AUDIT_RATE (e.g. 0.15):
         override route = AB_TEST (tag: 'tail_audit_pool')
  4. Rolling Drift Circuit-Breaker (every 20 audited + middle pairs):
     - Refit meta-analytic R^2 on recent window
     - If audited SHIP harm rate > alpha_ship OR bypass_yield < 20%:
         DISABLE eval-only gate -> revert to Offline-Funnel + Online A/B
```

- **Resultado:** Impede que a degradação silenciosa de calibração lance regressões ao longo de meses e desativa o gate automaticamente se retornos decrescentes anularem o ganho líquido de velocidade.

### Como Aplicar Passo a Passo

1. Adote como padrão parear evals offline (para iteração rápida em horas e descarte de rascunhos ruins) com testes A/B online (para verificação de lançamento com risco limitado e métricas de longo prazo).
2. Só ative um gate de Lançar/Matar sem A/B quando o R² intraclasse histórico, o rendimento de desvio e a velocidade de experimentos justificarem manter monitoramento contínuo de drift.
3. Anexe um pool imutável de auditoria aleatória (ex.: 10%–20% das decisões de Lançar e Matar redirecionadas para A/B online) desde o Dia 1 — nunca implante um gate sem auditoria.
4. Acompanhe R² corrigido em janela móvel, taxa de dano auditada nas caudas e métricas guardrail de longo prazo; volte automaticamente ao A/B pareado completo diante de drift ou retornos decrescentes.

- **Onde usar:** Governança de experimentação em produção para recursos de LLM/agentes decidindo como combinar suítes de eval offline com capacidade de testes A/B online.
- **Quando evitar:** Não implante um gate apenas por eval com auditoria aleatória em recursos de baixo volume (poucos experimentos por trimestre para dar poder estatístico à auditoria) nem quando comportamentos de longo prazo (retenção, confiança, churn) não possam ser aproximados por evals offline.
- **Verificação:** Audite as mudanças lançadas no último trimestre para confirmar que existem pares de auditoria aleatória nas caudas SHIP e KILL (não apenas na zona central A/B) e que guardrails online de longo prazo seguem monitorados pós-launch.

### Trade-Offs

- **Taxa maior de auditoria aleatória vs. maior vazão de decisões apenas por eval?** Uma fração maior de auditoria detecta drift mais cedo nas regiões de Lançar e Matar, mas reduz diretamente o número de decisões sem A/B — podendo corroer a vantagem original de velocidade.
- **Limiares conservadores livres de distribuição vs. limiares paramétricos normais bivariados?** Relaxar premissas distribucionais protege contra má especificação do modelo, mas empurra os limiares tanto para as caudas que quase nenhuma mudança se qualifica para deploy sem A/B, anulando o custo-benefício.

### Erros Comuns e Anti-Padrões

- Monitorar drift apenas a partir dos testes A/B da faixa central assumindo que as caudas não monitoradas de Lançar e Matar continuam bem calibradas.
- Eliminar testes A/B online por completo e otimizar exclusivamente para métricas offline de curto prazo enquanto a satisfação de longo prazo degrada silenciosamente.

### Conexões no Cérebro

- **[confirms] ai-engineering** (ai-architecture-user-feedback): Confirma o Cap. 10 de AIE: loops de feedback de usuários reais e experimentos online seguem essenciais porque evals offline perdem resultados de longo prazo e sofrem drift pós-deploy.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Aplica a governança contínua por fitness functions do Cap. 6 de FSA2 à experimentação de IA: uma fotografia estática de calibração decai sem auditorias aleatórias contínuas.

---

## Diagramas e Modelos Visuais

### Figure 3 (Inspected) + Figures 4 & 6 (Gate & Audit Flow) — Limiares de Decisão Calibrados por Surrogacy e Loop de Auditoria Aleatória

- **O que mostra:** Topo: distribuições lado a lado do Delta Offline Observado mostrando como uma Relação Forte produz caudas relevantes de MATAR (esquerda) e LANÇAR (direita), enquanto uma Relação Fraca empurra os limiares às extremidades levando quase tudo para TESTE A/B. Base: o gate operacional de 3 caminhos acrescido de um Pool de Auditoria Aleatória que redireciona parte das decisões de Lançar/Matar para A/B para detectar drift.
- **Como ler:** Compare primeiro a largura da faixa central TESTE A/B entre Relação Forte e Relação Fraca; depois siga um delta candidato pelo gate abaixo e observe o desvio de auditoria aleatória realimentando ground truth online no monitoramento de drift.
- **Insight central:** Surrogacy mais fraca colapsa automaticamente a eficiência do gate de volta para testes A/B, e mesmo uma relação forte exige auditoria aleatória nas caudas para não voar às cegas diante de drift pós-deploy.

```text
STRONG RELATIONSHIP (more eval-only)     WEAK RELATIONSHIP (mostly A/B test)
           |      ###      |                  |          ###          |
           |    #######    |                  |        #######        |
         **|  ###########  |**                |      ###########      |
       ****| ############# |****              |    ###############    |
     ******|###############|******          **|  ###################  |**
    -------+---------------+-------        ---+-----------------------+---
      KILL |   A/B TEST    | SHIP         KILL|       A/B TEST        |SHIP
           Observed eval delta                      Observed eval delta

                    +-----------------------------------------+
   Observed Eval -> |   SURROGACY-CALIBRATED DECISION GATE    |
                    +------+--------------------+------+------+
                           |                    |      |
           <= Kill thresh  |     middle band    |      | >= Ship thresh
                           v                    v      v
                   +--------------+       +--------+  +--------------+
                   |     KILL     |       |  A/B   |  |     SHIP     |
                   +------+-------+       |  TEST  |  +------+-------+
                          | (audit %)     +---+----+         | (audit %)
                          +--------->---------+<-------------+
                                              |
                         Paired online ground truth -> Drift Detection & Refit
```

### Figure 5 (Inspected) — Paradoxo de Simpson em Programas de Experimentação Agregados

- **O que mostra:** Efeito Online (eixo Y) plotado contra Efeito da Eval (eixo X) para duas classes distintas de mudanças: Classe A (grupo inferior esquerdo) e Classe B (grupo superior direito). Dentro de cada classe, a linha de tendência é totalmente horizontal (correlação zero), mas a linha pontilhada de Tendência Agregada sobe fortemente atravessando os dois grupos.
- **Como ler:** Observe primeiro as linhas horizontais contínuas dentro da Classe A (`a`) e da Classe B (`b`): notas maiores na eval NÃO preveem maior efeito online em nenhum dos grupos. Em seguida trace a diagonal pontilhada (`...`) ligando os dois grupos para ver como um estimador agregado ingênuo alucina forte surrogacy.
- **Insight central:** Agregar classes heterogêneas de mudanças pode gerar um R² aparentemente alto mesmo quando a eval offline tem poder preditivo zero para cada decisão real tomada dentro de cada classe.

```text
Online
effect ^
       |                                                      . '
       |                                   b   b   b     . ' b
       |                             --b---b---b---b---b---b---  Class B (slope = 0)
       |                                      . '    b     b
       |                                 . '
       |                            . '
       |                       . '
       |                  . '
       |       a     . ' a     a
       |     --a---a---a---a---a---a---  Class A (slope = 0)
       |         a   . '   a     a
       |        . '
       +---------------------------------------------------------> Eval effect

  Legend:  a = Class A (flat)   b = Class B (flat)   . ' = Pooled trend (illusory!)
```

## Comparação de Estratégias de Deploy para Recursos de LLM e Agentes

| Dimensão | Deploy Ingênuo Só por Eval Offline | Gate Calibrado por Surrogacy + Auditoria Aleatória | Funil Offline Pareado + Teste A/B Online |
| --- | --- | --- | --- |
| Mecanismo de limite de risco | Nenhum (delta pontual sem calibração) | Por premissa (distribuição condicional + R² meta-analítico + auditoria) | Por design (randomização direta em usuários reais) |
| Tempo de decisão | Horas | Horas para caudas extremas de Lançar/Matar; dias/semanas na faixa central + auditoria | Horas para podar rascunhos offline; dias/semanas na decisão final via A/B |
| Tratamento de ruído de medição | R² ingênuo severamente atenuado (ex.: 24% vs. 60% real) | Ajuste meta-analítico clássico usando erros-padrão offline e online | Capturado diretamente nos intervalos de confiança do A/B online |
| Exposição a paradoxo de Simpson e viés de juiz por braço | Severa (correlação ilusória ou inversão de sinal em trocas de modelo) | Exige estratificação estrita por classe + auditorias de independência de braço | Leitura online imune à autopreferência de juízes LLM offline |
| Visibilidade de drift e resultados de longo prazo | Cego para drift e para efeitos de longo prazo nos usuários | Detecta drift via auditorias aleatórias nas caudas; limitado em métricas de longo prazo | Visibilidade total do comportamento real e de resultados de longo prazo (padrão Spotify) |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#evaluation-methodology** (2026-11-19): Atualiza o Cap. 3 de AIE com a formalização estatística de 2026 do Spotify sobre surrogacy offline-online: mostra que o R² ingênuo subestima severamente boas evals sob ruído de medição (24% ingênuo vs. 60% real) exigindo ajuste meta-analítico clássico, e refina a análise de viés de LLM-as-a-judge para focar especificamente em viés dependente do braço (citando Ye et al. 2025 e Chen et al. 2025).
- **[UPDATES] ai-engineering#evaluate-ai-systems** (2026-11-19): Atualiza o Cap. 4 de AIE ao derivar um gate de decisão de três regiões (Matar/A/B/Lançar) cujos limiares se alargam conforme a surrogacy enfraquece, expor como o deploy do gate censura o ground truth nas regiões de Lançar/Matar e introduzir pools de auditoria aleatória para monitorar drift.
- **[CONFIRMS] ai-engineering#ai-architecture-user-feedback** (2026-11-19): Confirma a ênfase do Cap. 10 de AIE em loops de feedback de usuários reais: o Spotify usa evals offline intensamente para iterar rápido, mas continua pareando-as com testes A/B online porque A/B limita risco por design e captura resultados de longo prazo que evals offline não enxergam.
- **[CONFIRMS] arch-hard-parts#build-your-own-trade-off-analysis** (2026-11-19): Confirma a disciplina de análise de trade-offs do Cap. 15 de SAHP na experimentação de IA: relaxar premissas distribucionais frágeis ou custear pools de auditoria aleatória consome progressivamente o ganho de velocidade até que o teste A/B pareado volte a ser a escolha mais limpa.
