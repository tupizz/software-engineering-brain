# ART-23 · Zero Divergência entre Treino e Inferência no Tinker

> Por que saídas bit a bit idênticas entre treinador e amostrador (KL0) importam não só para estabilizar RL, mas sobretudo como um oráculo de correção sem ruído capaz de expor bugs sutis do PyTorch até o driver da NVIDIA.

- **Autor / Organização:** Thinking Machines Lab · Thinking Machines Lab
- **Publicado em:** 2026-12-14
- **Trilha:** Engenharia de Performance
- **Fonte Original:** https://thinkingmachines.ai/news/zero-train-inference-mismatch/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/thinking-machines-zero-train-inference-mismatch
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 11/13 extracted (1 skipped)

## Entendendo o Artigo

- **Problema resolvido:** No aprendizado por reforço (RL) para LLMs, treinadores otimizam vazão em lotes grandes enquanto amostradores equilibram vazão com baixa latência em lotes pequenos, gerando divergência KL > 0 nos passes forward dos mesmos pesos. Mesmo quando truques algorítmicos como importance sampling e clipping absorvem ruído sem viés, esse piso constante de KL esconde bugs enviesados cumulativos — condições de corrida no scheduler, erros off-by-one em atenção, truncamentos de precisão e carregadores de checkpoint incorretos — sobretudo em serviços gerenciados de RL onde o cliente não enxerga a infraestrutura.
- **Público-alvo:** Engenheiros de sistemas e performance de ML construindo stacks de RL para LLMs (PyTorch, SGLang, vLLM, Triton, CuteDSL), pesquisadores de pós-treinamento depurando colapso de recompensa e líderes de plataforma de IA operando serviços gerenciados de fine-tuning e RL.
- **Argumento central:** Alcançar passes forward bit a bit idênticos entre treinador e amostrador (KL0) com impacto desprezível na vazão transforma a divergência KL de uma métrica ambígua de ruído de fundo em um invariante cirúrgico de correção: qualquer KL diferente de zero com pesos e entradas idênticos expõe imediatamente bugs silenciosos de infraestrutura que verificações por tolerância deixam passar — de corridas de cache KV a cada milhões de tokens até parâmetros off-by-one na janela deslizante do FlashAttention, truncamentos BF16 na LM head e carregamentos parciais de checkpoint.
- **Progressão:** O relato apresenta o lançamento do KL0 sem custo adicional no Tinker para 5 famílias de modelos e explica a divergência de sistemas entre treinador e amostrador pela analogia bit a bit de um tabuleiro de Galton, contrasta ruído sem viés de ponto flutuante contra bugs enviesados cumulativos em benchmarks síncronos de LoRA no DeepMath (Qwen3.6-35B-A3B e Qwen3.8-27B), detalha quatro bugs reais de produção pegos exclusivamente graças ao KL0 (corridas entre overlap scheduler e Mamba radix cache, off-by-one window_size=W-1 no FlashAttention, truncamento BF16 na LM head do Inkling e divergência BF16/FP32 em checkpoint), e encerra mapeando os três regimes legítimos de KL não nulo (atraso de política em RL assíncrono com StableReinforce, reinícios/atualizações contínuas e arquiteturas sem almoço grátis como MLA e SWA bounded replay).

### Como Explicar para Humanos

Imagine duas máquinas soltando bolinhas pelo exatamente mesmo tabuleiro de pinos. Normalmente, pequenas diferenças de arredondamento de ponto flutuante espalham as bolinhas de forma ruidosa; se um único pino estiver torto mandando uma máquina para a esquerda e a outra para a direita, ninguém percebe no meio do ruído. O KL0 faz as duas máquinas percorrerem exatamente o mesmo caminho bit a bit sem nenhum ruído — assim, no instante em que um único pino no PyTorch, SGLang, Triton ou no carregador de checkpoint entorta, o alarme dispara na hora.

### Como Operacionalizar em LLMs

Operacionalize o KL0 sempre que projetar, auditar ou depurar uma stack de RL ou fine-tuning de LLMs: (1) trate a paridade bit a bit de logprobs entre treinador e amostrador (`KL = 0,0` em modo síncrono) primeiro como um invariante de correção sem ruído, e não apenas como estabilizador de RL; (2) troque limiares frouxos de tolerância por checagens de zero exato para que corridas raras de cache KV/overlap scheduler, parâmetros off-by-one de atenção (`window_size = W - 1`), truncamentos BF16 em matmul (`torch.mm(..., out_dtype=torch.float32)`) e cargas parciais em BF16 de checkpoint apareçam na hora; (3) em RL assíncrono, mantenha numérica bit a bit alinhada com estabilizadores off-policy como `StableReinforce`; e (4) em arquiteturas onde KL0 em produção custa vazão (`MLA`, `SWA bounded replay`), mantenha um build interno com KL0 como oráculo de correção no CI.

## Princípios Centrais

- **Uma Linha de Base Zero Exata Supera Limiares de Tolerância:** Quando a operação normal gera ruído KL > 0 (mesmo 0,00019–0,00112), bugs sutis ficam escondidos indefinidamente dentro da faixa de tolerância; exigir igualdade bit a bit (KL = 0) transforma qualquer sinal diferente de zero em detector imediato e inequívoco de falhas.
- **A Maior Alavanca do KL0 É a Verificação de Correção Full-Stack:** Mesmo quando correções algorítmicas como importance sampling e clipping toleram pequenas divergências sem viés, a paridade bit a bit entre treino e inferência captura bugs silenciosos em PyTorch, SGLang, vLLM, Triton, CuteDSL, carregadores de checkpoint e drivers de GPU.
- **Separe Ruído Sem Viés de Erros Enviesados Cumulativos:** Ruído sem viés vindo da não-associatividade de lotes ou atraso de política assíncrono pode ser mitigado estatisticamente, enquanto erros sistemáticos enviesados de bugs em kernels ou checkpoints se acumulam ao longo dos passos e desestabilizam execuções de RL.
- **Mantenha o KL0 como Oráculo Interno Mesmo Quando o Custo em Runtime É Alto:** Para arquiteturas nas quais a paridade bit a bit invariante a lote não é gratuita em produção (como MLA ou SWA bounded replay), implementar KL0 internamente ainda compensa para verificar a correção de kernels, caches e checkpoints.

---

## 1. Paridade Bit a Bit entre Treino e Inferência (KL0) e a Lacuna de Sistemas

- **Seção original:** # Zero Train-Inference Mismatch on Tinker
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/thinking-machines-zero-train-inference-mismatch#kl0-bitwise-parity-and-systems-gap

> **Em linguagem simples:** Treinadores de RL e amostradores de inferência são projetados para objetivos opostos — vazão em lotes grandes contra baixa latência em lotes pequenos — fazendo os mesmos pesos emitirem logprobs ligeiramente diferentes (KL > 0). O KL0 do Tinker elimina essa lacuna bit a bit em modelos principais sem custo extra, transformando qualquer divergência inesperada em detector instantâneo de bugs de infraestrutura.

### Teoria Completa e Raciocínio

Em 14 de dezembro de 2026, a Thinking Machines Lab anunciou que o Tinker passou a oferecer treinamento de RL com zero divergência entre treinador e amostrador (`KL0`) para a maioria dos modelos, com impacto desprezível na vazão e sem custo adicional para os clientes. Sob KL0, treinador e amostrador geram saídas bit a bit idênticas nos passes forward, garantindo logprobs idênticos para cada token. No lançamento, o KL0 está ativado por padrão em cinco famílias de modelos: Inkling (`Inkling 2 Small`, `Inkling 2 Mini`, `Inkling`, `Inkling Small`), Kimi (`Kimi 3.1 Pro`), GLM (`GLM 5.3` e `GLM 5.3 Flash`), Qwen (`Qwen3.8 27B`, `Qwen3.5 4B`, `Qwen3.5 9B`, `Qwen3.6/3.5 35B-A3B`, `Qwen4 35B-A3B`) e Nemotron (`Nemotron 3.5 Super`, `Nemotron 3.5 Lightning`, `Nemotron 3 Super 120B-A12B`).

A causa raiz da divergência treino-inferência é a especialização de sistemas dentro de pipelines de RL. O treinador pode otimizar exclusivamente para a vazão de lotes grandes, enquanto o amostrador precisa equilibrar vazão com baixa latência em lotes pequenos. Executar caminhos, tamanhos de lote e kernels distintos faz com que exatamente os mesmos pesos produzam probabilidades ligeiramente diferentes por token no forward de treino versus inferência — resultando em divergência de Kullback–Leibler (`KL`) maior que zero.

A Thinking Machines ilustra o que a paridade bit a bit entrega por meio de uma analogia visual de tabuleiro de pinos (Galton board): cada bola é uma trajetória cujo percurso pelos pinos forma uma sequência de bits, as barras comparam onde as bolas do amostrador e do treinador caem, e marcas vermelhas sob cada faixa indicam diferenças de contagem. Sem KL0, a dispersão numérica aleatória cria divergências ruidosas mesmo sem nenhum bug, escondendo totalmente um pequeno bug determinístico no amostrador (o quarto pino da quinta fileira sempre mandando o amostrador para a direita e o treinador para a esquerda). Com KL0 ligado, trajetórias sem bug seguem caminhos idênticos com KL zero — logo o único pino defeituoso gera imediatamente uma divergência isolada e impossível de ignorar.

Embora `KL > 0` possa prejudicar diretamente a estabilidade do RL e seja frequentemente mitigado de forma algorítmica, os autores destacam uma segunda propriedade ainda mais valiosa: esperar saídas bit a bit idênticas transforma qualquer divergência inesperada em um diagnóstico preciso de bugs nos motores de treino e inferência. Essa propriedade foi decisiva durante o treinamento dos modelos `Inkling`, revelando bugs sutis até nas camadas mais testadas da infraestrutura de ML — `PyTorch`, `SGLang`, `vLLM`, `Triton`, `CuteDSL` e até o `driver da NVIDIA` (muitas delas desenvolvidas por membros da própria equipe). Para usuários de serviços gerenciados como o Tinker, que têm pouca visibilidade da infraestrutura subjacente e nenhuma forma de diagnosticar falhas internas sozinhos, o KL0 entrega confiança real de que um treino falhou por escolhas de dados, recompensas ou ambiente — e não por falhas ocultas da plataforma.

### Princípio e Regra

- **Transforme Determinismo em Invariante de Correção Sem Ruído:** Quando dois motores de execução (treinador e amostrador) avaliam os mesmos pesos nas mesmas entradas, imponha passes forward bit a bit idênticos sempre que a vazão permitir, de modo que qualquer KL diferente de zero dispare imediatamente uma investigação de correção. *(Bugs full-stack de ML ocorrem em PyTorch, motores de inferência, kernels Triton/CuteDSL e drivers de GPU; uma linha de base zero exata remove a ambiguidade que permite que bugs de plataforma se passem por variância normal de RL.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O Tinker oferece zero divergência treinador-amostrador (`KL0`) para a maioria dos modelos com impacto desprezível na vazão e sem custo adicional; treinador e amostrador geram saídas bit a bit idênticas, garantindo logprobs idênticos para todo token.
- Modelos habilitados atualmente: `Inkling 2 Small`, `Inkling 2 Mini`, `Inkling`, `Inkling Small`; `Kimi 3.1 Pro`; `GLM 5.3` e `GLM 5.3 Flash`; `Qwen3.8 27B`, `Qwen3.5 4B`, `Qwen3.5 9B`, `Qwen3.6/3.5 35B-A3B`, `Qwen4 35B-A3B`; `Nemotron 3.5 Super`, `Nemotron 3.5 Lightning`, `Nemotron 3 Super 120B-A12B`.
- Divisão de sistemas: o treinador otimiza apenas vazão em lotes grandes; o amostrador equilibra vazão com baixa latência em lotes pequenos, causando divergência KL > 0.
- Ilustração do tabuleiro de pinos: cada bola é uma trajetória (sequência de bits pelos pinos); vermelho sob uma barra indica divergência de contagem; no bug, o quarto pino da quinta fileira envia o amostrador para a direita e o treinador para a esquerda.
- Bugs de correção foram descobertos ao treinar modelos `Inkling` em `PyTorch`, `SGLang`, `vLLM`, `Triton`, `CuteDSL` e até no `driver da NVIDIA`; clientes de serviços gerenciados têm pouca visibilidade da infraestrutura e precisam confiar que seus treinos não falham por fatores fora de seu controle.

**O que inferimos para engenharia:**
- Para plataformas gerenciadas multi-tenant de IA, expor um invariante exato observável pelo cliente como `KL = 0,0` síncrono a cada passo funciona como um SLA de confiabilidade mais forte que QA interno opaco, pois cada treino audita continuamente treino e inferência ponta a ponta.
- O fato de surgirem bugs até em camadas construídas por membros da própria equipe indica que rigor de revisão de código sozinho não substitui a verificação cruzada bit a bit em tempo de execução entre dois motores otimizados separadamente.

*O hook de asserção do invariante KL0 síncrono abaixo é uma criação original ilustrando como uma plataforma de RL impõe igualdade bit a bit de logprobs entre amostrador de rollout e treinador.*

### Exemplo Prático (Exemplo Criado para Ensino): Barreira de Paridade Bit a Bit de Logprobs em RL Síncrono (Hook de Asserção `KL0`)

- **Cenário:** Sua plataforma de RL executa um motor de inferência separado (SGLang/vLLM) para rollouts e um treinador PyTorch para atualizações de política na mesma versão síncrona de pesos, e você precisa detectar sem ruído qualquer regressão numérica ou de motor.
- **Implementação:** Compare a representação bruta de bits IEEE-754 (via `view(torch.int32)`) dos logprobs do amostrador e do treinador sempre que `sampler_weight_version == trainer_weight_version` e `kl0_enabled` estiver ativo; falhe rápido e capture um pacote mínimo de reprodução no primeiro token divergente.

```text
import torch

def assert_synchronous_kl0(
    sampler_logprobs: torch.Tensor,
    trainer_logprobs: torch.Tensor,
    sampler_step: int,
    trainer_step: int,
    kl0_enabled: bool,
) -> float:
    kl = (sampler_logprobs.exp() * (sampler_logprobs - trainer_logprobs)).sum(dim=-1).mean().item()
    if kl0_enabled and sampler_step == trainer_step:
        s_bits = sampler_logprobs.contiguous().view(torch.int32)
        t_bits = trainer_logprobs.contiguous().view(torch.int32)
        mismatch_mask = (s_bits != t_bits)
        if mismatch_mask.any():
            first_idx = mismatch_mask.nonzero(as_tuple=False)[0].tolist()
            raise RuntimeError(
                f"KL0 violation at step={trainer_step} idx={first_idx}: "
                f"sampler={sampler_logprobs[tuple(first_idx)].item():.9g} "
                f"trainer={trainer_logprobs[tuple(first_idx)].item():.9g} kl={kl:.3e}"
            )
    return kl
```

- **Resultado:** Transforma regressões silenciosas de motor em falhas determinísticas localizadas no token exato com coordenadas de reprodução, em vez de deixá-las corromper curvas de recompensa semanas depois.

### Como Aplicar Passo a Passo

1. Audite se seu treinador e seu motor de inferência hoje executam kernels, reduções dependentes de lote ou caminhos de precisão diferentes sobre pesos idênticos.
2. Adote kernels determinísticos invariantes ao tamanho do lote onde suportado para que rollouts síncronos e passes forward do treinador coincidam bit a bit (`KL = 0,0`).
3. Exponha o KL por passo entre amostrador e treinador como métrica de telemetria de primeira classe tanto para engenheiros de plataforma quanto para usuários de RL.
4. Conecte um alerta automático com captura de reprodutor para qualquer KL síncrono não nulo quando o KL0 estiver habilitado fora de janelas de atualização.

- **Onde usar:** Plataformas gerenciadas ou internas de pós-treinamento/RL de LLMs que combinam motores separados de inferência e treino (ex.: SGLang/vLLM + PyTorch/FSDP/Megatron).
- **Quando evitar:** Fine-tuning supervisionado (SFT) em motor único sem amostrador de rollout, ou arquiteturas em produção como MLA / SWA bounded replay onde o custo de vazão do KL0 em runtime é proibitivo (restrinja o KL0 a suítes de correção em CI nesses casos).
- **Verificação:** Execute 100 passos de RL síncrono com `kl0_enabled=True` variando tamanhos de lote e confirme `max_abs_logprob_diff == 0.0` e `KL == 0.0` em absolutamente todos os passos, validando também que injetar uma perturbação sintética em um único token dispara o alarme na hora.

### Trade-Offs

- **Exigir paridade bit a bit KL0 vs. aceitar pequeno KL > 0 e depender dos algoritmos de RL?** Aceitar pequeno KL > 0 evita o trabalho inicial de alinhamento de kernels, mas cega permanentemente sua equipe e clientes de serviços gerenciados para bugs silenciosos de motor, cache, precisão e driver escondidos abaixo do piso de ruído.
- **Ativar KL0 por padrão sem custo extra vs. oferecer como plano pago de depuração?** Tornar o KL0 padrão sem custo extra (quando o impacto na vazão é desprezível) transforma cada carga de RL dos clientes em garantia contínua de correção e elimina a desconfiança sobre a plataforma no pós-treinamento.

### Erros Comuns e Anti-Padrões

- Assumir que camadas consagradas open source ou de fornecedores (PyTorch, SGLang, vLLM, Triton, CuteDSL, drivers NVIDIA) estão livres de bugs apenas porque testes unitários passam.
- Esconder métricas de KL entre treinador e amostrador dos usuários de um serviço gerenciado de RL, impedindo-os de distinguir falhas de dados/recompensa de bugs de infraestrutura.

### Conexões no Cérebro

- **[updates] ai-engineering** (finetuning): Estende a cobertura de pós-treinamento do Cap. 7 de AIE com evidência de sistemas de 2026 mostrando que a paridade bit a bit sem custo extra (`KL0`) é viável em produção nas principais famílias de LLMs.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirma o Cap. 6 de FSA2: uma fitness function automatizada e exata (`KL == 0` em todo passo) governa a correção do sistema continuamente muito melhor que auditorias manuais.

---

## 2. Não-Associatividade de Ponto Flutuante, Ruído Sem Viés e Viés Acumulado

- **Seção original:** ## Where Bitwise Identical Outputs Matter in RL
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/thinking-machines-zero-train-inference-mismatch#unbiased-noise-vs-compounding-bias

> **Em linguagem simples:** A não-associatividade do ponto flutuante torna a inferência em lote de LLMs não determinística, gerando um pequeno ruído base de KL (como 0,00019–0,00112). Importance sampling e clipping toleram ruído sem viés, mas erros enviesados cumulativos vindos de bugs se escondem dentro desse ruído a menos que o KL0 zere exatamente a linha de base.

### Teoria Completa e Raciocínio

A Thinking Machines Lab conecta o KL0 ao seu artigo publicado mais de um ano antes sobre não-determinismo em LLMs: como a adição em ponto flutuante não é associativa, mudar o tamanho do lote altera a ordem das operações de redução nos kernels de GPU, tornando a inferência de LLMs não determinística. Eliminar essa não-associatividade dependente do lote permite alcançar `KL0` exato entre treinador e amostrador. Naquele trabalho anterior, a equipe também mostrou que a divergência entre treinador e amostrador pode desestabilizar o RL e derrubar a recompensa.

Na prática cotidiana de RL, contudo, essa divergência costuma ser tratada como um ruído sem viés cujo efeito é mitigado algoritmicamente com importance sampling e clipping. Além disso, o RL assíncrono introduz ruído adicional devido ao atraso de política (policy lag), no qual o treinador já avançou para uma versão mais nova dos pesos do que aquela usada pelos amostradores ao gerar o rollout.

Para quantificar empiricamente a linha de base síncrona, os autores mediram o KL entre amostrador e treinador a cada passo de RL síncrono usando Tinker LoRA (rank 32) no `DeepMath` por `100 passos` com `256 rollouts por passo`. Com o KL0 desligado, o `Qwen3.6-35B-A3B` apresentou KL médio de `0,00112` e o `Qwen3.8-27B` apresentou KL médio de `0,00019`. Com o KL0 ligado, ambos os modelos registraram exatamente `0` em todos os 100 passos.

Essas médias aparentemente minúsculas (`0,00019` e `0,00112`) explicam por que linhas de base ruidosas são tão traiçoeiras. O perigo mais grave no RL não é a oscilação sem viés, mas erros enviesados que se acumulam ao longo de muitos passos até desestabilizar o treino. Erros enviesados podem vir da própria divergência — como um deslocamento sistemático positivo ou negativo na recompensa — ou, mais comumente, de bugs. A comparação de degrau do artigo ('O mesmo bug, com e sem referência exata') resume a lição de sinal-ruído: quando uma mudança sutil faz amostrador e treinador discordarem levemente em um passo específico, o salto desaparece na curva flutuante sem KL0, enquanto sobre a linha plana em zero do KL0 o bug não tem onde se esconder e fica imediatamente evidente.

### Princípio e Regra

- **Elimine o Piso de Ruído para Expor Viés Cumulativo:** Não confunda uma divergência média pequena (1e-4 a 1e-3) com segurança; remova o ruído evitável de não-associatividade para que pequenos desvios enviesados apareçam com razão sinal-ruído infinita. *(Importance sampling e clipping amortecem ruído de média zero, mas bugs sistemáticos enviesados se acumulam ao longo dos passos e permanecem invisíveis sempre que sua magnitude fica abaixo da oscilação numérica de fundo.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Artigo anterior (>1 ano atrás) sobre não-determinismo em LLMs explicou como a não-associatividade de ponto flutuante torna a inferência não determinística quando o batching muda a ordem das operações, e corrigir isso viabiliza o KL0.
- A divergência treinador-amostrador é comumente tratada como ruído sem viés mitigado por importance sampling e clipping; RL assíncrono adiciona mais ruído pelo policy lag (treinador em versão de pesos mais nova que os amostradores).
- Benchmark de RL síncrono (`Tinker LoRA rank 32`, `DeepMath`, `100 passos`, `256 rollouts por passo`): `Qwen3.6-35B-A3B` média com KL0 off `0,00112`, `Qwen3.8-27B` média com KL0 off `0,00019`; ambos ficam em `0` em todos os passos com KL0 ligado.
- Erros enviesados cumulativos ao longo de muitos passos são mais preocupantes que ruído sem viés — causados pela própria divergência (ex.: deslocamento positivo ou negativo na recompensa) ou, mais comumente, por bugs.
- Visualização interativa de degrau ('O mesmo bug, com e sem referência exata'): uma leve discordância em um passo marcado se mistura ao ruído sem KL0, mas fica imediatamente clara com KL0.

**O que inferimos para engenharia:**
- Note que o modelo MoE (`Qwen3.6-35B-A3B`, KL médio `0,00112`) exibiu divergência base sem KL0 ~5,9× maior que o modelo denso (`Qwen3.8-27B`, KL médio `0,00019`) no mesmo setup LoRA no DeepMath — tornando pipelines MoE ainda mais vulneráveis a bugs ocultos sem KL0.
- Qualquer monitoramento que defina um limiar estático como `KL > 0,005` em uma stack ruidosa garante matematicamente cegueira para todo bug cujo impacto por passo fique entre `1e-5` e `1e-3`, mesmo que esses bugs envenenem facilmente treinos longos de RL.

*O script de comparação sinal-ruído abaixo é uma criação original ilustrando por que um bug enviesado de 5e-4 desaparece em uma linha de base ruidosa de 0,00112, mas dispara um alerta imediato em uma referência KL0.*

### Exemplo Prático (Exemplo Criado para Ensino): Detectando um Bug Sutil de 5e-4: Faixa de Tolerância vs. Referência KL0

- **Cenário:** No passo 42 de um treino de RL síncrono de 100 passos em um modelo MoE de 35B, uma atualização de kernel introduz uma pequena discrepância enviesada somando ~5e-4 ao KL por passo.
- **Implementação:** Compare um detector tradicional de tolerância 3-sigma calibrado em execuções ruidosas sem KL0 (média `0,00112`, desvio `~0,0004`) contra um detector estrito de referência exata KL0 (`kl > 0.0`).

```text
def evaluate_step_alert(step: int, kl: float, mode: str) -> str:
    if mode == "tolerance_non_kl0":
        # Calibrated on noisy Qwen3.6-35B-A3B baseline (mean ~0.00112, std ~0.0004)
        upper_bound = 0.00112 + 3 * 0.0004  # 0.00232
        # A +0.0005 biased bug lifts mean to 0.00162 -> STILL BELOW 0.00232!
        return "ALERT" if kl > upper_bound else "SILENT_PASS"
    if mode == "kl0_exact_reference":
        # Exact zero reference: any non-zero bit triggers immediately at step 42
        return "ALERT_BUG_EXPOSED" if kl > 0.0 else "EXACT_ZERO_OK"

# Step 42 with +0.0005 biased kernel bug:
# tolerance_non_kl0  (kl=0.00162) -> SILENT_PASS (compounds for 58+ steps)
# kl0_exact_reference (kl=0.00050) -> ALERT_BUG_EXPOSED (caught at step 42)
```

- **Resultado:** O monitor baseado em tolerância deixa a regressão enviesada passar em silêncio pelos 58 passos restantes, enquanto a checagem de referência exata KL0 a captura no primeiro passo em que ela ocorre.

### Como Aplicar Passo a Passo

1. Meça o KL síncrono base ao longo de 100 passos em modelos densos e MoE antes e depois de ativar kernels invariantes ao lote.
2. Separe explicitamente nos dashboards o KL síncrono (esperado `0,0` com KL0) do KL por policy lag em RL assíncrono para que o time nunca misture defasagem de política com bug numérico.
3. Elimine faixas frouxas de tolerância estática (ex.: `KL < 1e-2`) nas checagens síncronas de paridade; exija zero exato (`0,0`) sempre que pesos e entradas forem iguais.
4. Execute um canário curto de RL síncrono com KL0 (ex.: 10–100 passos) a cada atualização de kernel, runtime ou driver antes de liberar para jobs longos de RL assíncrono.

- **Onde usar:** Monitoramento de pós-treinamento em RL, qualificação de releases de atualizações de inferência/treino e depuração de quedas inexplicáveis de recompensa.
- **Quando evitar:** Não aplique asserções de `KL == 0` diretamente sobre rollouts assíncronos off-policy onde o policy lag gera KL legítimo diferente de zero (valide o KL0 em um passo sombra síncrono ou canário).
- **Verificação:** Verifique se o KL síncrono permanece plano em `0,0` ao longo de 100 passos em um benchmark como DeepMath LoRA, e confirme que um viés injetado de `1e-4` nos logits dispara alerta já no passo 1.

### Trade-Offs

- **Confiar em importance sampling + clipping vs. corrigir a não-associatividade na raiz?** Importance sampling e clipping continuam essenciais para deriva real off-policy/assíncrona, mas usá-los como desculpa para deixar o não-determinismo síncrono sem correção sacrifica o melhor diagnóstico contra bugs cumulativos.
- **Monitorar a média de KL nos passos vs. alertar em qualquer pico não nulo em um único passo?** Tirar médias dilui falhas raras de uma em milhões de tokens; sob KL0, alertar no primeiro token ou passo diferente de zero preserva a localização exata da falha.

### Erros Comuns e Anti-Padrões

- Descartar um KL base de `0,0002`–`0,001` como 'pequeno o suficiente' sem perceber que bugs enviesados da mesma escala se acumulam ao longo de centenas de passos de RL.
- Misturar divergência numérica síncrona e atraso de política assíncrono em um único gráfico de KL sem separação, impossibilitando atribuir regressões.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirma o Cap. 4 de PRAG ('Falhe Cedo' e invariantes assertivos): trocar checagens por tolerância frouxa por um invariante exato `KL = 0` impede que corrupção silenciosa se acumule sem aviso.
- **[confirms] ai-engineering** (evaluation-methodology): Reforça o rigor de medição do Cap. 3 de AIE: separar variância de média zero de viés sistemático é essencial antes de diagnosticar degradação do modelo.

---

## 3. Expondo Condições de Corrida Raras no Scheduler e Bugs Off-by-One em APIs de Kernel

- **Seção original:** ### Race conditions in the scheduler & ### FlashAttention sliding window API subtleties
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/thinking-machines-zero-train-inference-mismatch#catching-concurrency-and-kernel-api-bugs

> **Em linguagem simples:** O KL0 capturou duas classes notoriamente escorregadias de bugs de sistemas: condições de corrida de um em milhões de tokens no cache KV/radix dentro de overlap schedulers, e um bug off-by-one disseminado na janela deslizante do FlashAttention (passar 1024 em vez de 1023) que existia no SGLang, unsloth, Miles e na própria stack interna da Thinking Machines.

### Teoria Completa e Raciocínio

Motores modernos de inferência de LLMs sobrepõem agressivamente a preparação do próximo lote enquanto a GPU computa o lote atual, ao mesmo tempo em que leem e escrevem concorrentemente em caches KV e caches de prefixo compartilhados. Sem sincronização rigorosa entre essas fases sobrepostas, etapas concorrentes entram em condição de corrida e interferem entre si. A Thinking Machines relata ter observado essas corridas corromperem o cache KV, vazarem informações entre requisições independentes e causarem outros efeitos indesejados. Como uma corrida pode ocorrer apenas uma vez a cada milhões de tokens, avaliações comuns ou linhas de base ruidosas quase nunca a detectam. Sob KL0, até um único token corrompido em milhões dispara um sinal não nulo imediato.

Como exemplo concreto, a equipe destaca a interação entre o `Mamba radix cache` e o `overlap scheduler`. O KL0 permitiu tanto detectar quanto identificar a causa raiz do problema. Ainda mais revelador: mesmo após a correção, o desenvolvedor core do `SGLang` não se sentiu confiante no patch sem validá-lo em um ambiente de RL com KL0 — no qual a Thinking Machines Lab prestou suporte. Além desse caso, o KL0 continuou revelando muitos outros bugs ligados ao gerenciamento de cache KV.

Uma segunda classe de bug revelada pelo KL0 mora na fronteira semântica de APIs de kernels de alta performance — especificamente o parâmetro de janela deslizante (sliding window) do FlashAttention. Na API do FlashAttention, definir `window_size = W` permite que cada token atenda a `W` tokens à esquerda do token atual (além do próprio token). Portanto, para obter uma janela deslizante de tamanho `1024`, é obrigatório passar `1023` ao kernel do FlashAttention, e não `1024`.

Passar `1024` em vez de `1023` é extremamente fácil de deixar escapar — especialmente quando o motor de inferência usa um kernel de atenção diferente do treinador — porque um único token extra atendido em sequências longas desloca as probabilidades de maneira sutil o bastante para sumir no ruído normal sem KL0. Sem saídas bit a bit idênticas entre treinador e amostrador, quase ninguém percebe que algo está errado. A Thinking Machines relata ter visto esse mesmo bug em diversas bibliotecas open source populares — incluindo `SGLang`, `unsloth` e `Miles` (várias com PRs em andamento) — e admite abertamente que sua própria stack interna tinha exatamente esse bug até implementar o KL0.

### Princípio e Regra

- **Use Paridade Bit a Bit para Capturar Corridas Raras e Bugs Off-by-One de Fronteira:** Valide overlap schedulers, caches compartilhados de prefixo/radix e kernels de atenção distintos contra um oráculo treinador bit a bit idêntico ao longo de milhões de tokens e comprimentos de sequência que excedam todas as fronteiras de janela deslizante. *(Corridas de cache KV de uma em milhões de tokens (incluindo vazamento de dados entre requisições) e semânticas off-by-one de APIs de kernel (`window_size = W - 1`) geram variações agregadas minúsculas que escapam de testes de tolerância, mas quebram na hora a paridade bit a bit.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Motores de inferência sobrepõem a preparação do próximo lote ao cálculo do lote atual e leem/escrevem concorrentemente caches KV e de prefixo compartilhados; falta de sincronização corrompe o cache KV e vaza informações entre requisições.
- Corridas podem ocorrer apenas uma vez em milhões de tokens; o KL0 converte corridas raras em sinal não nulo imediato.
- Bug ilustrativo: interação entre `Mamba radix cache` e `overlap scheduler` detectada e diagnosticada via KL0; mesmo após o fix, o desenvolvedor core do `SGLang` não confiou na correção sem um setup de RL com KL0 (com ajuda da Thinking Machines); o KL0 seguiu encontrando muitos outros bugs de cache KV.
- API de janela deslizante do FlashAttention: definir `window_size = W` atende a `W` tokens à esquerda do atual, logo uma janela de `1024` exige passar `1023`.
- Visto em bibliotecas open source populares (`SGLang`, `unsloth`, `Miles`, com PRs em andamento) e na própria stack interna da Thinking Machines até implementarem o KL0.

**O que inferimos para engenharia:**
- Vazamento de cache KV entre requisições sob um overlap scheduler não é apenas um bug de convergência de RL — é também uma vulnerabilidade de isolamento de dados e segurança multi-tenant, tornando o teste de estresse com KL0 valioso mesmo para times focados apenas em serving de inferência.
- Testes unitários de atenção com janela deslizante precisam incluir explicitamente sequências com comprimento `L > W` (ex.: `L = 1025` para `W = 1024`) comparando os dois kernels; testes com sequências curtas (`L <= W`) jamais exercitam a fronteira off-by-one.

*A checagem de fronteira do FlashAttention e o harness de estresse do overlap scheduler abaixo são criações originais codificando o contrato exato `1024 -> 1023` e a validação contínua por milhões de tokens via KL0.*

### Exemplo Prático (Exemplo Criado para Ensino): Adaptador Explícito de Janela Deslizante e Teste de Estresse KL0 de Cache Multi-Requisição

- **Cenário:** Você está integrando um kernel FlashAttention de janela deslizante junto a um cache KV radix com overlap scheduler no seu motor de inferência e quer evitar tanto a armadilha `W` vs `W-1` quanto corrupções raras de cache entre requisições.
- **Implementação:** Encapsule a fronteira do kernel em um helper tipado convertendo `sliding_window_tokens` inclusivo para `left_window = sliding_window_tokens - 1` do FlashAttention, e proteja PRs com um teste de estresse KL0 com sequências longas (`L > W`) e prefixos compartilhados concorrentes.

```text
def flash_attn_window_arg(sliding_window_tokens: int) -> tuple[int, int]:
    """FlashAttention window_size=(W_left, 0) attends to W_left tokens LEFT of current.
    For a total causal sliding window of 1024 tokens (including self), pass (1023, 0)."""
    assert sliding_window_tokens >= 1
    return (sliding_window_tokens - 1, 0)

# Mandatory CI gate before merging scheduler/cache or attention PRs:
# 1. Sequence lengths MUST exceed window boundary (e.g., L = 1025, 2048 for window=1024)
# 2. Mix overlapping shared prefixes + cache evictions + overlap scheduling across >=10M tokens
# 3. Assert trainer_logprobs == sampler_logprobs BIT-FOR-BIT (KL == 0.0) on every token
```

- **Resultado:** Elimina regressões off-by-one de janela deslizante em tempo de teste e entrega aos mantenedores do motor verificação de alta confiança de que correções de corrida no scheduler/cache KV realmente se sustentam sob carga.

### Como Aplicar Passo a Passo

1. Audite todos os pontos de chamada de `window_size` do FlashAttention tanto no treino quanto na inferência para garantir que uma janela inclusiva `N` passe `N - 1` tokens de contexto à esquerda.
2. Escreva testes diferenciais KL0 especificamente nos comprimentos de sequência `L = N + 1` e `L = 2 * N` para que qualquer erro off-by-one na fronteira de atenção dispare divergência imediata de bits.
3. Exija um teste contínuo de estresse com KL0 por milhões de tokens com overlap scheduling e cache de prefixo/radix ativos antes de declarar qualquer correção de concorrência em cache KV concluída.
4. Trate qualquer pico raro de KL não nulo sob serving concorrente como potencial corrupção de cache ou vazamento entre requisições, nunca como ruído inofensivo.

- **Onde usar:** Desenvolvimento de motores de inferência (SGLang, vLLM, kernels Triton/FlashAttention customizados), refatorações de cache radix/KV/Mamba e mudanças em overlap schedulers.
- **Quando evitar:** Modelos sem atenção de janela deslizante não precisam da checagem `W - 1` (embora o teste contínuo de cache de prefixo/radix sob KL0 continue plenamente aplicável).
- **Verificação:** Confirme `flash_attn_window_arg(1024) == (1023, 0)`, rode uma comparação treinador vs. amostrador em `seq_len = 1025` exigindo `KL == 0,0`, e execute um teste de estresse com overlap scheduler + cache de prefixo confirmando zero divergências de bits em milhões de tokens.

### Trade-Offs

- **Ativar overlap scheduling + cache radix por vazão vs. simplificar a sincronização?** Overlap scheduling e cache de prefixo/radix trazem grandes ganhos de vazão no serving, mas introduzem corridas sutis de concorrência; combiná-los com um gate de estresse KL0 captura o ganho de velocidade sem aceitar corrupção silenciosa de KV nem vazamento entre requisições.
- **Usar kernels de atenção especializados diferentes para treino e serving vs. compartilhar um único kernel?** Kernels separados otimizam o layout de memória de cada carga (prefill/decode vs. backward no treino), mas dobram o risco de desalinhamentos sutis de API como `1024` vs. `1023` se não forem travados juntos por um teste diferencial KL0.

### Erros Comuns e Anti-Padrões

- Testar atenção de janela deslizante apenas em prompts curtos (`L <= window_size`), o que deixa bugs off-by-one de `window_size` totalmente sem cobertura.
- Aprovar uma correção de condição de corrida em cache KV usando apenas testes curtos de fumaça em vez de um teste de estresse com KL0 por milhões de tokens.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (concurrency): Confirma o Cap. 6 de PRAG: estado mutável compartilhado (caches KV/radix) acessado em etapas concorrentes sobrepostas produz corrupção rara e não determinística se a sincronização não for desenhada e verificada explicitamente.
- **[updates] ai-engineering** (inference-optimization): Atualiza as práticas de otimização de inferência do Cap. 9 de AIE com evidência de produção de 2026 de que cache de prefixo/radix, overlap scheduling e kernels de atenção exigem testes de paridade bit a bit para evitar bugs silenciosos de correção e vazamento entre requisições.

---

## 4. Descobrindo Truncamento Silencioso de Precisão e Carregamento Assimétrico de Checkpoints

- **Seção original:** ### Extra truncation & ### Incorrect checkpoints
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/thinking-machines-zero-train-inference-mismatch#catching-precision-and-checkpoint-bugs

> **Em linguagem simples:** Mesmo quando concorrência e argumentos de kernel estão impecáveis, pequenas diferenças de precisão entre treinador e amostrador — como truncar a saída da matmul da LM head para BF16 antes de converter para FP32, ou carregar um pequeno subconjunto de parâmetros FP32 como BF16 — passam direto por checagens de tolerância e só aparecem sob KL0.

### Teoria Completa e Raciocínio

Como treinadores e amostradores de inferência normalmente mantêm bases de código, kernels customizados e pipelines de precisão separados, pequenas divergências numéricas surgem com facilidade mesmo quando as fórmulas matemáticas parecem idênticas no papel. A Thinking Machines destaca dois bugs concretos de precisão que o oráculo KL0 expôs em produção.

Primeiro, em `Extra truncation`, a equipe pegou um bug sutil de precisão na LM head durante o treinamento do `Inkling`. No lado do treinador, os logits da LM head eram calculados a partir de duas entradas `BF16` diretamente em saída `FP32` usando o argumento nativo `out_dtype` do `torch.mm`, evitando perda de precisão por truncamento intermediário. No lado do amostrador, porém, o kernel emitia a saída do `torch.mm` em `BF16` — truncando a precisão — e só depois convertia de volta para `FP32`. Como o tensor final terminava em `FP32` nos dois lados, uma checagem ingênua do dtype final pareceria idêntica; o KL0 capturou a perda de precisão e a Thinking Machines enviou a correção upstream para o `SGLang`.

Segundo, em `Incorrect checkpoints`, os autores ressaltam que a lógica de carregamento de checkpoints para treinadores e amostradores costuma ser bastante convoluta e mantida em caminhos separados. Em um checkpoint interno, um pequeno subconjunto de parâmetros foi armazenado em `BF16` quando deveria estar em `FP32` para o treinador. A lógica separada de carregamento do amostrador acabou evitando esse bug, criando uma assimetria silenciosa de precisão nos pesos entre os dois motores.

De forma decisiva, essa minúscula diferença de precisão gerou um KL diferente de zero sob KL0 que levou os engenheiros direto ao subconjunto incorreto do checkpoint — enquanto a Thinking Machines registra explicitamente que seu caminho anterior sem KL0, baseado em tolerância, falhou em detectar o problema. Juntos, esses dois incidentes provam por que tolerâncias do tipo 'perto o bastante em FP32/BF16' falham na engenharia real de ML: perda de precisão concentrada em tensores sensíveis (como logits da LM head ou subconjuntos em FP32) distorce silenciosamente os logprobs permanecendo invisível abaixo das tolerâncias convencionais.

### Princípio e Regra

- **Verifique Precisão Intermediária de Acumulação e Paridade de Pesos Ponta a Ponta:** Trate checagens de dtype apenas no tensor final e tolerâncias numéricas frouxas como insuficientes; verifique tanto a acumulação intermediária dos kernels (`out_dtype`) quanto os dtypes carregados tensor a tensor entre treinador e amostrador via paridade bit a bit KL0. *(Truncar em BF16 antes de converter para FP32 ou carregar um pequeno subconjunto de parâmetros em BF16 em vez de FP32 mantém o mesmo tipo final e erros abaixo da tolerância, enquanto corrompe silenciosamente os logprobs.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Bug da LM head no Inkling (`Extra truncation`): o treinador calculava logits com 2 entradas `BF16` e saída `FP32` usando o argumento nativo `out_dtype` do `torch.mm`, evitando truncamento; o amostrador truncava a saída do `torch.mm` para `BF16` e depois convertia de volta para `FP32`.
- A correção do bug de truncamento na LM head foi enviada upstream para o `SGLang`.
- Bug de checkpoint (`Incorrect checkpoints`): a lógica de carregamento de checkpoints para treinadores e amostradores é convoluta; um checkpoint interno salvou um pequeno subconjunto de parâmetros em `BF16` que deveriam ser `FP32` para o treinador, enquanto o carregador separado do amostrador evitou o bug.
- O KL não nulo sob KL0 revelou essa diferença mínima de precisão; o caminho anterior sem KL0, baseado em tolerância, falhou em detectar o problema.

**O que inferimos para engenharia:**
- Como a LM head projeta diretamente para logits do tamanho do vocabulário que alimentam `log_softmax`, mesmo o truncamento de mantissa de 7 bits do BF16 em logits grandes provoca deslocamentos relevantes nas caudas de probabilidade que distorcem razões de importance sampling.
- Qualquer stack com dois carregadores de checkpoint separados (treinador vs. motor de inferência) deve executar uma comparação automatizada de manifesto `(nome_parametro, dtype_carregado, sha256_dos_bytes)` a cada sincronização de checkpoint, além da paridade forward KL0.

*O diagnóstico em Python abaixo é uma criação original demonstrando tanto a armadilha `torch.mm(..., out_dtype=torch.float32)` vs. truncamento BF16 quanto um diff de manifesto de dtypes de checkpoint entre treinador e amostrador.*

### Exemplo Prático (Exemplo Criado para Ensino): Capturando Truncamento BF16 na LM Head e Assimetria de Dtype em Checkpoints

- **Cenário:** Seu motor de inferência retorna logits em `FP32` e carrega o mesmo caminho de checkpoint do treinador, mas o KL0 síncrono dispara uma pequena divergência não nula.
- **Implementação:** Primeiro compare os dtypes carregados e hashes brutos dos tensores entre treinador e amostrador; em seguida audite os kernels da LM head garantindo `out_dtype=torch.float32` nativo em vez de saída `BF16` seguida de `.float()`.

```text
import torch

# 1) LM-Head Precision Contract (Trainer vs Sampler)
def lm_head_correct(hidden_bf16: torch.Tensor, weight_t_bf16: torch.Tensor) -> torch.Tensor:
    # Native FP32 output directly from BF16 matmul (no intermediate BF16 truncation)
    return torch.mm(hidden_bf16, weight_t_bf16, out_dtype=torch.float32)

def lm_head_buggy(hidden_bf16: torch.Tensor, weight_t_bf16: torch.Tensor) -> torch.Tensor:
    # BUG: truncates matmul output to BF16, then upcasts -> looks FP32, breaks KL0!
    return torch.mm(hidden_bf16, weight_t_bf16).to(torch.float32)

# 2) Checkpoint Loader Parity Audit
def audit_checkpoint_dtypes(trainer_state: dict, sampler_state: dict) -> list[str]:
    diffs = []
    for name in sorted(set(trainer_state) | set(sampler_state)):
        t_dt = trainer_state[name].dtype
        s_dt = sampler_state[name].dtype
        if t_dt != s_dt:
            diffs.append(f"{name}: trainer={t_dt} vs sampler={s_dt}")
    return diffs  # Must be [] before trusting any RL run
```

- **Resultado:** Aponta exatamente truncamentos BF16 escondidos dentro de wrappers tipados como FP32 e sinaliza na hora qualquer subconjunto de pesos carregado em precisão divergente entre treinador e amostrador.

### Como Aplicar Passo a Passo

1. Audite a LM head e projeções sensíveis à precisão tanto no treinador quanto no motor de inferência para verificar acumulação nativa com `out_dtype=torch.float32` sem truncamento oculto para BF16.
2. Compare manifestos `(nome_param, dtype, bytes_exatos)` entre treinador e amostrador após salvar/carregar checkpoints e após sincronizações de pesos.
3. Nunca confie apenas em `torch.allclose(..., atol=1e-3, rtol=1e-2)` em testes de paridade treinador-amostrador quando o KL0 for suportado — exija igualdade bit a bit em logits/logprobs.
4. Envie correções descobertas via auditorias KL0 upstream (como a Thinking Machines fez no SGLang) para que futuras atualizações do motor não reintroduzam a mesma regressão de precisão.

- **Onde usar:** Pipelines de treino/serving de LLMs em precisão mista (BF16/FP8/FP32), kernels customizados de LM head ou matmul fundida e arquiteturas com dois carregadores de checkpoint.
- **Quando evitar:** Experimentos intencionais de quantização pós-treinamento em que o motor de inferência serve deliberadamente pesos quantizados em precisão menor (ex.: FP8/INT4) frente a um treinador FP16/BF16 — ainda assim, rode antes uma checagem KL0 em precisão alinhada para separar erro de quantização de bug no carregador.
- **Verificação:** Execute `audit_checkpoint_dtypes` retornando zero divergências, verifique se os logits da LM head coincidem bit a bit entre treinador e amostrador (`(t_logits.view(torch.int32) == s_logits.view(torch.int32)).all()`), e confirme testes protegendo o caminho `out_dtype`.

### Trade-Offs

- **Manter carregadores de checkpoint separados para treino e amostrador vs. unificar em um único schema/carregador?** Carregadores separados acomodam topologias distintas de sharding (FSDP/PP vs. TP), mas multiplicam bugs silenciosos de dtype e mapeamento de chaves; se a separação for inevitável, imponha diffs automáticos de manifesto de dtype e checagens forward KL0 a cada carga.
- **Emitir FP32 direto via `out_dtype` vs. gravar logits em BF16 para economizar banda de memória?** Gravar logits em BF16 reduz pela metade o tráfego de saída da LM head ao custo de truncamento bem antes do softmax; se o treinador usa saída FP32 enquanto o amostrador trunca para BF16, a divergência oculta quebra o KL0 e enviesa sutilmente as atualizações de RL.

### Erros Comuns e Anti-Padrões

- Confiar em checagens de tolerância `torch.allclose` para validar paridade treinador-amostrador, o que falhou explicitamente em detectar o bug do subconjunto de checkpoint BF16 vs. FP32.
- Assumir que dois kernels têm precisão idêntica apenas porque os tensores finais retornados compartilham o mesmo dtype `torch.float32`.

### Conexões no Cérebro

- **[extends] legacy-code** (characterization-tests): Estende os Testes de Caracterização de Feathers para infraestrutura de ML em precisão mista: o KL0 bit a bit atua como trava comportamental exata capturando pequenas regressões de precisão em carregadores duplos convolutos.
- **[confirms] ai-engineering** (evaluate-ai-systems): Confirma o Cap. 4 de AIE: discrepâncias sutis de infraestrutura e precisão distorcem saídas do modelo silenciosamente a menos que sejam medidas com verificações de alta resolução.

---

## 5. Regimes Legítimos de KL Não Nulo, Limites Arquiteturais e Trade-Offs Operacionais

- **Seção original:** ## Non-zero KL cases & ## Conclusion
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/thinking-machines-zero-train-inference-mismatch#nonzero-kl-regimes-and-architectural-tradeoffs

> **Em linguagem simples:** O KL0 garante KL zero apenas quando treinador e amostrador executam entradas idênticas sobre pesos idênticos. Três regimes reais ainda produzem KL não nulo ou deixam o KL0 desligado por padrão — policy lag em RL assíncrono, reinícios/atualizações contínuas e arquiteturas como MLA ou SWA bounded replay onde o KL0 não sai de graça — mas a numérica bit a bit continua ajudando em todos eles.

### Teoria Completa e Raciocínio

A Thinking Machines define com cuidado a fronteira exata do contrato do KL0: ele garante logprobs bit a bit idênticos quando o treinador e o amostrador executam exatamente as mesmas entradas com exatamente os mesmos pesos. Fora desse regime síncrono de pesos idênticos, engenheiros precisam conhecer três casos distintos nos quais o KL pode legitimamente ser diferente de zero ou nos quais o KL0 não vem ligado por padrão.

Primeiro, no RL assíncrono, o KL será naturalmente diferente de zero devido ao atraso de política (policy lag), já que o treinador avançou para uma versão de pesos mais nova do que a usada pelos amostradores ao gerar os rollouts. De forma importante, os autores relatam que, mesmo no RL assíncrono, manter a numérica bit a bit alinhada entre treino e amostragem tem desempenho igual ou superior às linhas de base padrão sem KL0 — porque você ainda elimina o viés numérico dos motores sobre a defasagem de política. Para deriva off-policy intencional em que treinador e amostrador não podem ser idênticos, o Tinker também oferece o `StableReinforce`, um método para estabilizar execuções de RL sob divergência treinador-amostrador.

Segundo, eventos operacionais de ciclo de vida em uma plataforma distribuída gerenciada podem causar divergências temporárias de política: especificamente, reinícios de sistema e atualizações contínuas (rolling updates) no Tinker podem gerar políticas desalinhadas por um breve período. A Thinking Machines documenta isso com transparência como uma limitação conhecida atual, observando que `KL = 0` volta a valer logo em seguida.

Terceiro, o KL0 não é ativado por padrão em todas as arquiteturas porque certos mecanismos arquiteturais impedem fazê-lo com eficiência — citando especificamente `MLA` (Multi-Head Latent Attention) e `SWA bounded replay` (Sliding Window Attention bounded replay). Nessas arquiteturas, o KL0 deixa de ser um 'almoço grátis' em vazão de produção. Ainda assim, a Thinking Machines frequentemente implementa o KL0 internamente para fins de verificação de correção, impedindo que bugs se escondam no desenvolvimento. Encerrando o relato, os autores resumem o objetivo maior: RL já envolve escolhas difíceis o bastante em dados, recompensas e ambientes — o KL0 nos modelos mais usados do Tinker libera os usuários de desconfiar da infraestrutura e de se preocupar com bugs numéricos sutis, assim como facilitou o próprio pós-treinamento da empresa.

### Princípio e Regra

- **Desacople Paridade Numérica de Defasagem de Política e Custo em Runtime:** Preserve numérica bit a bit alinhada em RL assíncrono junto de estabilizadores off-policy (`StableReinforce`), anote explicitamente janelas transitórias de reinício/rolling update e rode o KL0 como gate interno de correção em CI quando arquiteturas em produção (`MLA`, `SWA bounded replay`) tornarem o KL0 caro em runtime. *(Confundir policy lag legítimo ou reinícios operacionais com bugs de motor gera fadiga de alertas, enquanto abandonar totalmente o KL0 em arquiteturas caras desperdiça seu poder de detecção de bugs durante o desenvolvimento de kernels e checkpoints.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O KL0 garante logprobs bit a bit idênticos quando treinador e amostrador rodam as mesmas entradas com os mesmos pesos, mas existem três regimes de KL não nulo.
- RL assíncrono: o KL é não nulo devido ao policy lag, porém o alinhamento numérico bit a bit performa igual ou melhor que baselines sem KL0; o Tinker lida com deriva off-policy intencional usando `StableReinforce`.
- Reinícios de sistema e atualizações contínuas (rolling updates) no Tinker: políticas desalinhadas podem ocorrer temporariamente (limitação conhecida atual), retornando a KL = 0 logo depois.
- Modelos sem KL0 por padrão: aspectos arquiteturais impedem executar o KL0 com eficiência — especificamente `MLA` e `SWA bounded replay` — deixando de ser 'almoço grátis'; a Thinking Machines ainda costuma implementar o KL0 internamente para verificar correção.
- Conclusão: RL já envolve muitas escolhas difíceis (dados, recompensas, ambientes); o KL0 libera usuários do Tinker de desconfiar da infraestrutura e de bugs numéricos sutis, e facilitou o próprio pós-treinamento deles.

**O que inferimos para engenharia:**
- Separar 'KL0 ativo por padrão em produção' de 'modo de verificação KL0 apenas no CI' permite que times de plataforma mantenham 100% de detecção de bugs em arquiteturas MLA e SWA bounded replay sem pagar imposto permanente de GPU em produção.
- Anotar a telemetria de rollouts com metadados de `restart_or_rolling_update_epoch` evita que monitores automáticos de KL0 acionem plantonistas durante rolling updates planejados, ao mesmo tempo em que valida o retorno imediato ao zero logo após o evento.

*A configuração de roteamento de modos operacionais abaixo é uma criação original codificando os três regimes de KL não nulo do Tinker e o fallback em CI para MLA/SWA bounded replay.*

### Exemplo Prático (Exemplo Criado para Ensino): Matriz Operacional de Política KL0 entre Síncrono, Assíncrono, Rolling Updates e Modelos MLA/SWA

- **Cenário:** Sua plataforma de pós-treinamento atende modelos densos/MoE padrão junto com modelos MLA e SWA bounded replay, executa jobs de RL síncronos e assíncronos e faz atualizações contínuas de infraestrutura.
- **Implementação:** Classifique cada modelo e job em um perfil explícito de política KL0 para que alertas disparem apenas em bugs reais preservando a vazão em arquiteturas onde KL0 tem custo.

```text
kl0_policy_profiles:
  standard_sync_rl:        # e.g. Inkling, Qwen3.8/3.6/4, GLM 5.3, Kimi 3.1, Nemotron
    prod_kl0_default: true
    kl_invariant: "exact_zero_unless_rolling_update"
    rolling_update_grace_steps: 2  # Must return to KL == 0 immediately after

  async_rl_with_policy_lag:
    prod_kl0_numerics: true        # Matches/beats non-KL0 baseline even with lag
    off_policy_stabilizer: "StableReinforce"
    ci_sync_shadow_kl0_gate: true  # Verifies zero numeric drift on equal weights

  non_free_lunch_arch:     # e.g. MLA, SWA bounded replay
    prod_kl0_default: false        # Avoid runtime throughput tax
    internal_ci_kl0_oracle: true   # Still run KL0 internally on kernel/checkpoint PRs
```

- **Resultado:** Evita falsos alarmes durante policy lag assíncrono ou rolling updates, preserva vazão de GPU em produção para MLA/SWA bounded replay e mantém detecção completa de bugs bit a bit em todas as arquiteturas no CI.

### Como Aplicar Passo a Passo

1. Mantenha a numérica bit a bit KL0 ativada durante execuções de RL assíncrono e combine-a com um estabilizador off-policy como `StableReinforce` para lidar com policy lag legítimo.
2. Instrumente reinícios de sistema e rolling updates com tags explícitas por passo para separar picos temporários de desalinhamento de bugs persistentes e verificar automaticamente o retorno a `KL = 0`.
3. Meça o overhead de vazão do KL0 por arquitetura de modelo; ative KL0 por padrão onde o custo for desprezível e desative em produção apenas para designs de alto custo como `MLA` ou `SWA bounded replay`.
4. Mantenha uma suíte interna de correção KL0 mesmo para arquiteturas sem KL0 padrão em produção, garantindo que bugs de scheduler, kernel e checkpoint continuem sendo pegos antes do release.

- **Onde usar:** Plataformas multi-modelo de RL que suportam treino síncrono e assíncrono, deploys contínuos e arquiteturas heterogêneas de atenção (GQA, MoE, MLA, SWA).
- **Quando evitar:** Nunca use 'rodamos RL assíncrono' ou 'usamos MLA' como desculpa para abandonar totalmente os testes de correção KL0 — no mínimo execute um oráculo KL0 síncrono no CI de pré-release.
- **Verificação:** Verifique se execuções assíncronas com numérica KL0 empatam ou superam baselines sem KL0, se rolling updates voltam a `KL = 0` dentro da janela de tolerância definida e se modelos MLA/SWA passam em um gate síncrono interno de KL0 no CI.

### Trade-Offs

- **KL0 sempre ligado em produção vs. KL0 apenas no CI para MLA e SWA bounded replay?** Quando uma arquitetura impede execução eficiente invariante a lote, rodar o KL0 apenas em pipelines internos de correção preserva a vazão de GPU em produção mantendo a captura de bugs determinísticos de kernel, cache e checkpoint — ao custo de não detectar corridas raras ao vivo durante jobs de clientes.
- **Tolerar breves picos de KL em reinícios/rolling updates vs. drenar todos os rollouts sincronamente?** Permitir desalinhamentos transitórios durante rolling updates preserva disponibilidade e utilização do cluster, desde que a plataforma documente a limitação com transparência e valide o retorno rápido a `KL = 0`.

### Erros Comuns e Anti-Padrões

- Desligar a numérica bit a bit alinhada em RL assíncrono apenas porque o policy lag já deixa o KL diferente de zero.
- Deixar stacks de MLA ou SWA bounded replay sem nenhum teste interno de KL0 apenas porque o KL0 fica desativado por padrão em produção.

### Conexões no Cérebro

- **[confirms] philosophy-design** (designing-for-performance): Confirma o Cap. 20 de APOSD: meça o custo real de performance antes de assumir que um invariante limpo é caro — o KL0 tem overhead desprezível na maioria dos modelos e só é adiado para o CI onde MLA/SWA bounded replay realmente cobra caro.
- **[updates] philosophy-design** (define-errors-out-of-existence): Refina o Cap. 10 de APOSD para numérica de ML: eliminar o não-determinismo evitável define para fora da existência a classe ambígua 'ruído vs. bug', deixando apenas deriva off-policy genuína ou bugs reais.

---

## Diagramas e Modelos Visuais

### Figure 1 (Interactive Galton Pegboard) — Analogia do Tabuleiro de Galton: Paridade Bit a Bit de Trajetórias vs. Bug Oculto no Amostrador

- **O que mostra:** Compara trajetórias do amostrador e do treinador como bolas descendo por pinos (cada caminho = sequência de bits) em 'Sem KL0' vs. 'Com KL0', com e sem um pequeno bug determinístico no quarto pino da quinta fileira (enviando o amostrador para a direita e o treinador para a esquerda).
- **Como ler:** Compare as barras do histograma na base esquerda vs. direita: marcadores vermelhos (`!`) sob as colunas mostram onde as contagens do treinador diferem das do amostrador. À esquerda (Sem KL0), a dispersão ruidosa gera marcas vermelhas em quase todas as colunas, escondendo o pino defeituoso; à direita (Com KL0), trajetórias sem bug coincidem 100% (`KL = 0`), então o pino defeituoso cria um pico isolado e inconfundível.
- **Insight central:** Um bug determinístico pontual (4º pino, 5ª fileira) desaparece dentro da dispersão de ponto flutuante sem KL0, mas quebra imediatamente a identidade exata bit a bit quando o KL0 está ativado.

```text
        WITHOUT KL0 (Noisy Scatter)                  WITH KL0 (Bitwise Identical)
       ============================                 ==============================
                 ( ball )                                     ( ball )
                o  o  o  o                                   o  o  o  o
               o  o  o  o  o                                o  o  o  o  o
  Row 5 -->  o  o  o [BUG] o  o   (4th peg: S->R, T->L)   o  o  o [BUG] o  o
             / \  / \  / \  / \                           |      /  \      |
  Bins:   [S!=T] [S!=T] [S!=T] [S!=T]                   [S=T]  [T>S] [S>T]  [S=T]
  Red:      !      !      !      !                        .      !     !      .
  Result: Noise hides faulty peg (KL > 0 always)        No bug: 100% identical, KL=0
          Cannot tell bug from batch jitter             Bug: exact isolated mismatch!
```

### Figure 2 & 3 (DeepMath LoRA KL Chart + Step-Change Reference) — Linhas de Base de KL em RL Síncrono (DeepMath LoRA) e Detecção de Bugs com Referência Exata

- **O que mostra:** Topo: KL empírico por passo ao longo de 100 passos de RL síncrono (Tinker LoRA rank 32, DeepMath, 256 rollouts/passo) comparando KL0 desligado (`Qwen3.6-35B-A3B` média `0,00112`; `Qwen3.8-27B` média `0,00019`) contra KL0 ligado (`0` em todo passo). Base: o mesmo pequeno bug injetado em um passo marcado, oculto pelo ruído sem KL0 vs. saltando limpo do zero com KL0.
- **Como ler:** Acompanhe horizontalmente nos passos de treino 0 a 100: sem KL0, ambos os modelos oscilam acima de zero (5,9× mais alto no MoE 35B-A3B do que no denso 27B), engolindo um pequeno bug de degrau na linha tracejada; com KL0, a curva fica totalmente plana no eixo x até o passo exato em que um bug introduz divergência não nula.
- **Insight central:** Zerar o KL síncrono de 0,00019–0,00112 para exatamente 0 transforma regressões sutis de infraestrutura em alarmes inconfundíveis de degrau no passo exato em que ocorrem.

```text
1) SYNCHRONOUS RL KL (Tinker LoRA rank 32, DeepMath, 100 steps, 256 rollouts/step)
KL
0.0015 |  ~^~v~~^~~v~^~~v~~^~v~~^~   Qwen3.6-35B-A3B (KL0 off, mean 0.00112)
0.0005 |  ._.-._.-._.-._.-._.-._.-   Qwen3.8-27B     (KL0 off, mean 0.00019)
0.0000 |__________________________   BOTH MODELS     (KL0 on:  0 EVERY STEP)
       0                        100 (steps)

2) THE SAME SMALL BUG: NOISY BASELINE vs. EXACT ZERO REFERENCE
Without KL0:  ~^~v~~^~|~~^~v~^~~v~   <-- Bug starts at '|', invisible in jitter
With KL0:     ________|^^^^^^^^^^^   <-- Exact 0 before '|', instant alarm at '|'
                      ^ bug injected
```

## Regimes de Paridade Treino-Inferência: Qualidade do Sinal, Visibilidade de Bugs e Custo Operacional

| Regime | Sinal Esperado de KL | Poder de Detecção de Bugs Ocultos | Perfil de Vazão / Custo | Melhor Uso Operacional |
| --- | --- | --- | --- | --- |
| Sem KL0 (Baseado em Tolerância) | Ruidoso > 0 (ex.: média síncrona 0,00019–0,00112) | Baixo — deixa passar corridas raras de KV, SWA 1024 vs 1023, truncamento BF16 na LM head e subconjuntos BF16/FP32 em checkpoint | Vazão base; depende de importance sampling e clipping | Apenas baseline legado; inseguro como único gate de correção |
| RL Síncrono com KL0 (Padrão no Tinker) | Zero exato em todo passo (logprobs bit a bit idênticos) | Máximo — transforma corridas de 1 em milhões no scheduler e bugs de 1 bit de precisão/API em alarmes imediatos | Impacto desprezível na vazão; custo extra zero em Inkling/Kimi/GLM/Qwen/Nemotron | RL padrão em produção e oráculo contínuo de correção full-stack |
| Numérica KL0 + RL Assíncrono (Policy Lag) | Não nulo apenas devido à defasagem de política (atraso de pesos) | Alto quando combinado com canário síncrono KL0; elimina viés numérico sobre o policy lag | Vazão assíncrona total; empata/supera baselines sem KL0 (+ StableReinforce para deriva) | RL assíncrono de alta vazão onde policy lag off-policy é intencional |
| KL0 Interno Só no CI (MLA / SWA Bounded Replay) | Zero exato no CI interno; KL0 em produção desligado por padrão | Alto em pré-release (pega bugs de kernel, cache e checkpoint); sem linha de base zero ao vivo | Evita overhead em produção onde o KL0 não é almoço grátis | Arquiteturas em que a execução invariante a lote em produção cobra custo real de vazão |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#finetuning** (2026-12-14): Demonstra em dez/2026 que RL com treinador e amostrador bit a bit idênticos (`KL0`) pode rodar por padrão com impacto desprezível na vazão em 5 grandes famílias de LLMs (Inkling, Kimi 3.1, GLM 5.3, Qwen3.5–4, Nemotron 3–3.5), mudando o monitoramento de KL de ajuste ruidoso de estabilidade para um invariante exato de correção full-stack, combinável com `StableReinforce` sob policy lag assíncrono.
- **[UPDATES] ai-engineering#inference-optimization** (2026-12-14): Atualiza os trade-offs de otimização de inferência com evidências reais de bugs em produção: otimizações agressivas de serving (overlap scheduling, caches KV radix/prefixo/Mamba, kernels FlashAttention de janela deslizante passando `1024` em vez de `1023` e matmuls de LM head truncadas em BF16) introduzem corrupções raras, vazamentos entre requisições e deslocamentos enviesados de logprobs se não forem verificadas contra um oráculo KL0 — ressaltando que `MLA` e `SWA bounded replay` ainda impõem custo de eficiência em runtime.
- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-12-14): Confirma a Paranoia Pragmática ('Falhe Cedo' e contratos assertivos) na infraestrutura moderna de GPU/ML: trocar checagens numéricas por tolerância (que deixaram passar um bug interno de checkpoint BF16 vs. FP32) por um invariante exato `KL = 0` expõe falhas silenciosas em PyTorch, SGLang, vLLM, Triton, CuteDSL e drivers da NVIDIA.
- **[UPDATES] philosophy-design#define-errors-out-of-existence** (2026-12-14): Aplica o princípio de Ousterhout a sistemas numéricos de ML: remover a não-associatividade de ponto flutuante dependente do lote elimina toda a classe ambígua de falhas 'ruído benigno vs. bug cumulativo' em execuções síncronas, deixando apenas linhas de base zero limpas ou sinais inconfundíveis de bug.
