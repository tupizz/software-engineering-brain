# FSA2 Capítulo 24: Tornando as Equipes Eficazes

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 715–748 (PDF 715–748)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch24-making-teams-effective
- **Verificação:** 10/10 (2027-01-01) · Ledger 31/31 extracted

> **Resumo direto:** Grandes arquitetos de software não jogam diagramas por cima do muro — integram-se à equipe em um único time virtual colaborativo, calibram restrições para formar a 'sala' de tamanho adequado, ajustam continuamente seu envolvimento pelos cinco fatores de Liderança Elástica (-100 a +100), monitoram equipes grandes para Perda de Processo, Ignorância Pluralista e Difusão da Responsabilidade, aplicam checklists curtos sem ordem rígida apoiados pelo Efeito Hawthorne e comunicam fronteiras claras de decisão (como a pirâmide Especial/Geral/Framework) ancoradas em justificativa de negócio.

## §24.1–24.4 · Colaboração Bidirecional, Limites, Três Personalidades de Arquiteto e Liderança Elástica (pp. 715–732)

> **Ideia simples:** Entregas unidirecionais tradicionais entre arquitetos e desenvolvedores falham porque a arquitetura evolui a cada iteração — forme um único time virtual bidirecional. Pense nas restrições como uma 'sala' para o time: arquitetos Controladores fazem a sala apertada demais (frustração e saída de devs), arquitetos de Poltrona fazem solta demais (confusão e POCs infinitas), e arquitetos Eficazes ajustam seu envolvimento dinamicamente de -100 a +100 por cinco fatores de Liderança Elástica (familiaridade, tamanho, experiência, complexidade e duração).

**Colaboração vs. Silos Unidirecionais** (**Figuras 24-1 e 24-2**, pp. 715–719): Separar arquitetura (características, estilos, componentes lógicos) e desenvolvimento (diagramas de classe, UI, código-fonte e testes) por muros físicos/virtuais e uma seta unidirecional (**Figura 24-1**) falha porque decisões não chegam aos devs e mudanças no código não voltam ao arquiteto. A **Figura 24-2** derruba essas barreiras unindo ambos em um único **time virtual** com comunicação bidirecional, **liderança** e **mentoria** em cada iteração.

**Limites e Restrições (Metáfora da 'Sala')** (**Figura 24-3**, pp. 719–721): Restrições formam a 'sala' de trabalho. **Apertada demais** -> barra bibliotecas/ferramentas úteis, causa frustração e saída de devs. **Frouxa demais** -> obriga devs a decidirem a arquitetura, gerando excesso de POCs, debates improdutivos e confusão. **Limites adequados** -> criam equipes eficazes.

**Três Personalidades de Arquiteto** (pp. 721–724):
1. **Arquiteto Controlador (pp. 721–722)**: Cria limites apertados microgerenciando detalhes (proibir bibliotecas open-source, ditar nomes/tamanho de método, escrever pseudocódigo — roubando a arte da programação). Muito comum em devs recém-promovidos. Exemplo do livro: para um componente lógico `Reference Manager`, o arquiteto define o componente, operações principais (`GetData`, `SetData`, `ReloadCache`, `NotifyOnUpdate`) e integrações — desenhar um cache paralelo interno é papel do desenvolvedor!
2. **Arquiteto de Poltrona (pp. 722–724)**: Não programa há muito tempo (ou nunca programou), ignora detalhes práticos, entrega diagramas vagos e desaparece (ex.: sistema de negociação de ações com apenas 2 caixas: Sistema de Negociação e Motor de Conformidade). Fácil de fingir ('escrever código não dá para fingir, ser arquiteto dá'). Indicadores: ausente, não domina negócio/tecnologia, sem prática, ignora complexidade/manutenção/testes. Produz limites frouxos.
3. **Arquiteto Eficaz (p. 724)**: Estabelece restrições adequadas, garante ferramentas certas, remove obstáculos, colabora de perto e conquista respeito.

**Qual o Grau de Envolvimento? Liderança Elástica (Roy Osherove)** (**Figuras 24-4..24-6**, **Tabelas 24-1 e 24-2**, pp. 724–732): Adaptado da *Liderança Elástica* de **Roy Osherove** para cinco fatores em escala fixa de **±20 pontos** (**-100 Poltrona** a **+100 Controlador**, reavaliada continuamente ao longo do projeto e ponderável conforme o contexto):
1. **Familiaridade com a equipe**: Conhecem-se bem (`-20`) vs. Membros novos (`+20`, evitar panelinhas).
2. **Tamanho da equipe**: Pequena (`<=5 devs`, `-20`) vs. Grande (`>=12 devs`, `+20`).
3. **Experiência geral**: Experientes (`-20`, facilitador) vs. Maioria júnior (`+20`, mentor; separe experiência técnica da de domínio se o domínio for complexo).
4. **Complexidade do projeto**: Simples (`-20`) vs. Alta complexidade (`+20`).
5. **Duração do projeto (contra-intuitivo!)**: **Curto (ex.: 2 meses) = `-20`** (o time já tem urgência aguda; excesso de controle atrasa) vs. **Longo (ex.: 2 anos) = `+20`** (urgência cai, almoços longos/férias; arquiteto mantém ritmo e prioriza o mais difícil; médio ~6 meses = `-20` no Cenário 2).
- **Cenário 1 (Tabela 24-1, Fig. 24-5)**: Novos (`+20`), Pequena 4 (`-20`), Experientes (`-20`), Simples (`-20`), 2 meses (`-20`) = **`-60`** (facilitar sem atrapalhar).
- **Cenário 2 (Tabela 24-2, Fig. 24-6)**: Conhecem-se bem (`-20`), Grande 12 (`+20`), Maioria júnior (`+20`), Alta complexidade (`+20`), 6 meses (`-20`) = **`+20`** (mentor/coach ativo sem interromper).

### Princípio: Integre-se em Um Único Time Virtual e Calibre Seu Controle Continuamente com Liderança Elástica
- **Regra:** Substitua entregas unidirecionais por colaboração bidirecional, defina componentes lógicos e contratos sem roubar o design de classes e reavalie periodicamente os cinco fatores de Liderança Elástica para dimensionar corretamente os limites da equipe.
- **Por que vale:** O mesmo nível de controle arquitetural que ajuda um time júnior de 12 pessoas em projeto complexo sufoca um time sênior de 4 pessoas em entrega de 2 meses.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Contrasta barreiras unidirecionais tradicionais (Figura 24-1) com time virtual bidirecional (Figura 24-2) e limites apertados/frouxos/adequados da 'sala' (Figura 24-3, pp. 715–721).
- Descreve Controlador (operações do `Reference Manager` vs. carregador paralelo interno), Poltrona (diagrama de 2 caixas para ações) e Arquiteto Eficaz (pp. 721–724).
- Adapta a Liderança Elástica de Roy Osherove à escala ±20 de 5 fatores (Figuras 24-4..24-6, Tabelas 24-1 e 24-2: Cenário 1 = -60, Cenário 2 = +20, incluindo a regra contra-intuitiva de duração curta vs. longa, pp. 724–732).

**Inferência:**
- Recalcular a escala de Liderança Elástica a cada trimestre também ajuda no planejamento de capacidade: um arquiteto apoia duas equipes `-60` com segurança, mas não duas equipes `+60`.

*O exemplo trabalhado reproduz ambos os cenários do livro (Tabelas 24-1 e 24-2) junto da regra exata de fronteira componente-vs-classe do Reference Manager na p. 722.*

### Exemplo Prático (Criado): Calibrando Envolvimento nos Cenários 1 e 2 (Tabelas 24-1 e 24-2) + Fronteira do Reference Manager
- **Cenário:** Um arquiteto acompanha dois projetos simultâneos: entrega tática de 2 meses com 4 seniores (Cenário 1) e plataforma complexa de 6 meses com 12 devs maioria júnior (Cenário 2).
- **Implementação:** Pontue os 5 fatores (±20 cada) para alocar tempo diário e respeitar a fronteira entre componente lógico e design interno de classes.

```text
Scenario 1: Familiarity(+20) + Size4(-20) + Senior(-20) + Simple(-20) + 2mo(-20) = -60 -> Light facilitator
Scenario 2: Familiarity(-20) + Size12(+20) + Junior(+20) + Complex(+20) + 6mo(-20) = +20 -> Active mentor

Boundary Check (Reference Manager, p. 722):
  Architect owns: Component identity, core API (GetData, SetData, ReloadCache, NotifyOnUpdate), collaborators
  Developer owns: Internal parallel-loader pattern, data structures, class diagrams, code
```

- **Resultado:** O arquiteto dedica ~80% do tempo diário de mentoria ao Cenário 2 enquanto deixa o Cenário 1 entregar rápido sem microgerenciamento.

### Como Aplicar
1. Integre-se diretamente ao time de desenvolvimento para trocar entregas unidirecionais por colaboração bidirecional.
2. Pare especificações arquiteturais em componentes lógicos, operações centrais e colaboradores — deixe design interno de classes e padrões com os devs.
3. Pontue os cinco fatores de Liderança Elástica no início do projeto e reavalie periodicamente conforme familiaridade, tamanho e complexidade mudam.
4. Lembre-se da regra contra-intuitiva de duração: intervenha menos em entregas urgentes de 2 meses (-20) e mais em projetos longos de 2 anos (+20).
- **Onde usar:** Início de cada projeto/equipe, planejamento de capacidade multiequipes e mentoria de arquitetos recém-promovidos.
- **Quando NÃO usar:** Nunca trate a pontuação ±20 como matemática rígida congelada no Dia 1 — pondere fatores dominantes (como experiência) e ajuste conforme o time amadurece.
- **Verificação:** Você sabe sua pontuação atual de Liderança Elástica em cada equipe e confirma que não está escrevendo pseudocódigo nem sumindo após o kickoff?

### Trade-Offs e Erros Comuns
- **Maior envolvimento (+20..+60) vs. facilitação mais leve (-20..-60)** Maior envolvimento protege times juniores/grandes/complexos contra deriva arquitetural, ao custo de menor largura de banda para outros times e risco de cair em postura Controladora.
- [Erro comum] Arquiteto Controlador: escrever pseudocódigo ou ditar estruturas internas de dados dos componentes lógicos.
- [Erro comum] Arquiteto de Poltrona: desenhar diagramas de 2 caixas e desaparecer no projeto seguinte.
- [Erro comum] Supercontrolar projetos curtos e urgentes de 2 meses onde excesso de interferência destrói a velocidade.

### Links
- [extends] **negotiation-and-leadership-skills/sec-25-2-architect-as-leader-and-team-integration**: O Capítulo 25 estende a Liderança Elástica e colaboração em time virtual do Capítulo 24 para gestão de agenda, 4 Cs de liderança e integração prática com o time.

- **Termos de busca:** collaboration virtual team boundaries constraints room metaphor control-freak architect armchair architect effective architect Reference Manager Elastic Leadership Roy Osherove 5 factors familiarity size experience complexity duration Table 24-1 Table 24-2 liderança elástica arquiteto controlador arquiteto de poltrona

---

## §24.5–24.8 · Sinais de Alerta da Equipe, Listas de Verificação, Efeito Hawthorne e Orientação na Pilha em Camadas (pp. 732–748)

> **Ideia simples:** Quando uma equipe está grande demais? Observe três sinais: Perda de Processo (conflitos frequentes de merge segundo a Lei de Brooks), Ignorância Pluralista (silêncio diante de decisões ruins por medo de parecer desinformado) e Difusão da Responsabilidade (tarefas esquecidas como motoristas passando por um carro quebrado numa rodovia movimentada). Fortaleça times com checklists curtos sem ordem fixa (Conclusão de Código, Testes Unitários/Funcionais, Lançamento — automatizando o automatizável e usando o Efeito Hawthorne) e orientação gráfica clara para bibliotecas exigindo justificativa técnica e de negócio.

**Três Sinais de Alerta de Tamanho de Equipe** (**Figuras 24-7 e 24-8**, pp. 732–737):
1. **Perda de Processo (Lei de Brooks, Figura 24-7, pp. 732–734)**: Cunhado por **Fred Brooks** em *The Mythical Man-Month* (Addison-Wesley, 1995) — adicionar pessoas atrasa o projeto pois **a produtividade real é sempre menor que o potencial coletivo** (a diferença = perda de processo). Sintoma observável: **conflitos frequentes de merge** indicando trabalho sobreposto. Remédio: buscar **paralelismo** (serviços/áreas separadas); se não houver fluxos paralelos, alertar o GP de que adicionar pessoas reduzirá a produtividade.
2. **Ignorância Pluralista (pp. 734–735)**: Todos rejeitam uma decisão em privado mas concordam em público por medo de estarem perdendo algo óbvio (como em *A Roupa Nova do Imperador* de Hans Christian Andersen). Exemplo: equipe grande aprova mensageria entre serviços remotos enquanto um membro percebe que um firewall bloqueia a comunicação, mas se cala (em equipe menor falaria e migrariam para REST). Remédio: observar linguagem corporal nas reuniões, perguntar diretamente a céticos e apoiá-los mesmo se errarem.
3. **Difusão da Responsabilidade (Figura 24-8, pp. 735–737)**: Em equipes grandes, tarefas caem no esquecimento porque todos assumem que outro cuidará — como um carro quebrado numa estrada rural (todos param) versus uma rodovia movimentada (milhares passam achando que alguém já ajudou).

**Listas de Verificação Eficazes e o Efeito Hawthorne** (**Figuras 24-9 e 24-10**, **Quadro 1**, pp. 737–744): Inspirado em pilotos (ex.: flaps a 10 graus antes da decolagem) e em **Dr. Atul Gawande** (*The Checklist Manifesto*, Picador, 2011 — reduzindo infecções hospitalares a quase zero). **Quando NÃO usar (Figura 24-9, p. 738)**: NUNCA coloque fluxos sequenciais com tarefas dependentes (como os 5 passos de criação de tabela no BD) nem processos simples sem erros em checklists, e evite excesso de checklists (**Lei dos Retornos Decrescentes**). **Bons checklists**: sem ordem rígida, focados em itens frequentemente pulados (inclusive o óbvio!), curtos e removendo tudo o que puder ser **automatizado**.
**Quadro 1 — O Efeito Hawthorne (p. 740)**: Pessoas melhoram seu comportamento quando acreditam estar sendo observadas (como câmeras falsas ou relatórios raramente lidos). Explique o valor, construa o checklist com o time e anuncie verificações — na prática, auditorias pontuais ocasionais evitam marcações falsas.
**Três Checklists Mais Úteis (pp. 741–744)**:
- **1. Conclusão de Código ('Definição de Pronto', Figura 24-10, pp. 741–742)**: Todos os 7 itens da Fig. 24-10: *(1) Limpeza e formatação de código; (2) Validador customizado; (3) Log de auditoria em atualizações; (4) Sem exceções engolidas; (5) Valores hardcoded convertidos em constantes; (6) Apenas métodos públicos chamam `setFailure()` [automatizar e remover!]; (7) Incluir `@ServiceEntrypoint` na classe de API [manter no checklist]*.
- **2. Testes Unitários e Funcionais (pp. 742–743)**: Normalmente o **mais longo**; cresce a cada bug encontrado pelo QA (caracteres especiais, valores mín/máx, casos extremos, campos ausentes).
- **3. Lançamento de Software (pp. 743–744)**: Normalmente o **mais volátil** — atualizado a cada falha de build/deploy (configurações de servidor, novas bibliotecas JAR/DLL, scripts de migração de banco).

**Orientação e Governança da Pilha em Camadas** (**Figura 24-11**, **Quadro 2**, pp. 744–748): Para novas bibliotecas de terceiros, faça duas perguntas: *(1) Há sobreposição com algo já existente?* *(2) Qual a justificativa técnica E comercial?* **Quadro 2 — O Impacto das Justificativas Comerciais (p. 746)**: Em projeto Java complexo, um dev obcecado por **Scala** quase fez dois colegas-chave pedirem demissão; o arquiteto prometeu apoiar Scala SE ele apresentasse justificativa comercial cobrindo treinamento e reescrita -> no dia seguinte voltou humilde reconhecendo zero valor de negócio, virou um dos melhores membros e os dois colegas ficaram!
**Pirâmide Gráfica da Figura 24-11 (pp. 747–748)**: **(1) Finalidade especial** (PDF, código de barras -> **Decisão do desenvolvedor**, sem consultar arquiteto); **(2) Objetivo geral** (Apache Commons, Guava -> dev analisa sobreposição/justificativa, **Aprovação do arquiteto**); **(3) Estrutura / Framework** (Hibernate, Spring -> **Decisão exclusiva do arquiteto**). **Resumo (p. 748)**: Rejeita a visão de que eficácia da equipe cabe apenas a gerentes — liderança técnica e dinâmica de equipe fazem parte essencial do papel do arquiteto.

### Princípio: Detecte Disfunções de Equipes Grandes Cedo, Use Checklists Curtos Não Sequenciais e Desenhe Pirâmides Claras de Autonomia
- **Regra:** Previna Perda de Processo (conflitos de merge -> fluxos paralelos), Ignorância Pluralista (convide céticos silenciosos) e Difusão da Responsabilidade (mantenha times enxutos); use checklists curtos sem ordem rígida (automatizando o possível) reforçados por auditorias pontuais; e publique fronteiras visuais de decisão exigindo justificativa de negócio.
- **Por que vale:** Salvaguardas psicológicas e checklists enxutos eliminam deslizes recorrentes de qualidade, evangelismo tecnológico tóxico e falhas silenciosas de design com muito mais eficiência do que burocracia pesada.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Detalha os três sinais de equipe grande demais: Perda de Processo / Lei de Brooks (Fred Brooks, 1995, Figura 24-7), Ignorância Pluralista (A Roupa Nova do Imperador, exemplo firewall/mensageria) e Difusão da Responsabilidade (estrada rural vs. rodovia, Figura 24-8, pp. 732–737).
- Cita The Checklist Manifesto de Atul Gawande (2011), Lei dos Retornos Decrescentes, checklist ruim sequencial (Figura 24-9), Efeito Hawthorne (Quadro 1, p. 740) e 3 checklists: Conclusão de Código (todos os 7 itens da Figura 24-10), Testes Unitários/Funcionais (mais longo) e Lançamento (mais volátil, pp. 737–744).
- Narra o caso do entusiasta de Scala com justificativa comercial (Quadro 2, p. 746) e a pirâmide da Figura 24-11 (Finalidade especial = dev decide, Objetivo geral = arquiteto aprova, Framework = arquiteto decide, pp. 744–748).

**Inferência:**
- A volatilidade do checklist de lançamento espelha postmortems modernos: cada incidente de deploy vira uma verificação concreta — e depois uma barreira automatizada no pipeline de CI/CD.

*O exemplo de evolução do checklist de lançamento abaixo é um exemplo criado ilustrando a Seção 24.6.3 ao lado dos itens exatos das Figs. 24-9..24-11.*

### Exemplo Prático (Criado): Evoluindo e Automatizando um Checklist de Lançamento Após Falhas em Produção
- **Cenário:** Dois lançamentos consecutivos falham — um por flag ausente na configuração de produção e outro por índice de migração SQL não aplicado.
- **Implementação:** Adicione ambas as causas raízes ao Checklist de Lançamento volátil (Seção 24.6.3), faça checagens pontuais (Efeito Hawthorne) e automatize a verificação de migração na sprint seguinte para removê-la da lista manual.

```text
Release Checklist (v1 -> v2 -> v3):
  [ ] External config server / Vault keys diffed for prod env       (Added after outage #1)
  [ ] New third-party JAR/NPM licenses & versions recorded          (Baseline)
  [x] DB migration scripts verified against prod schema             (Added after outage #2 -> automated in CI in v3 & REMOVED from manual list!)
```

- **Resultado:** O checklist permanece enxuto, com alto sinal e ligado a falhas reais enquanto a automação absorve verificações repetíveis.

### Como Aplicar
1. Audite equipes procurando conflitos frequentes de merge (Perda de Processo), silêncio em reuniões (Ignorância Pluralista) e tarefas perdidas (Difusão da Responsabilidade).
2. Introduza no máximo três checklists curtos sem ordem rígida (Conclusão de Código, Testes Unitários/Funcionais, Lançamento) cocriados com a equipe.
3. Automatize todo item automatizável (como verificar chamadas a `setFailure()`) removendo-o da lista manual; aplique auditorias pontuais (Efeito Hawthorne).
4. Publique uma pirâmide visual de autonomia (Especial = dev decide; Geral = arquiteto aprova; Framework = arquiteto decide) exigindo justificativa técnica e de negócio.
- **Onde usar:** Equipes em crescimento (>6–12 devs), times com defeitos recorrentes de PR/deploy ou proliferação descoordenada de bibliotecas/frameworks.
- **Quando NÃO usar:** Nunca transforme fluxos passo a passo dependentes (Fig. 24-9) em checklists nem crie dezenas de checklists longos (Lei dos Retornos Decrescentes).
- **Verificação:** Todos os checklists são curtos e independentes de ordem, itens automatizáveis foram migrados ao CI e os devs conhecem exatamente sua faixa de decisão de bibliotecas?

### Trade-Offs e Erros Comuns
- **Usar o Efeito Hawthorne (auditorias pontuais anunciadas) para reforçar checklists (p. 740)** Reduz drasticamente marcações mecânicas com baixo esforço, mas funciona melhor APÓS criar senso de propriedade e explicar o valor — nunca como policiamento punitivo.
- [Erro comum] Transformar fluxos sequenciais dependentes (Fig. 24-9) em checklists.
- [Erro comum] Criar dezenas de checklists longos até ninguém mais usá-los (Lei dos Retornos Decrescentes).
- [Erro comum] Adicionar desenvolvedores em código com altos conflitos de merge sem criar paralelismo (Lei de Brooks).
- [Erro comum] Relegar dinâmica de equipe e orientação como 'papel apenas do gerente de projeto'.

### Links
- [reinforces] **architecture-decisions/sec-21-1-decision-antipatterns-and-architectural-significance**: A história do entusiasta de Scala no Quadro 2 reforça diretamente a regra do Capítulo 21 de que valor de negócio é o teste decisivo para propostas técnicas.

- **Termos de busca:** process loss Fred Brooks Mythical Man-Month 1995 Brooks Law merge conflicts pluralistic ignorance Emperor New Clothes diffusion of responsibility rural road highway Atul Gawande Checklist Manifesto 2011 Law of Diminishing Returns Hawthorne Effect code completion checklist setFailure ServiceEntrypoint unit functional testing checklist release checklist layered stack pyramid special purpose general purpose framework Scala enthusiast business justification perda de processo ignorância pluralista efeito hawthorne

---

## Todas as 11 Figuras Inspecionadas (Redesenhos Originais)

### Figure 24-1 (p. 716, PDF 716) — Papéis Tradicionais dos Arquitetos e dos Desenvolvedores
- **O que mostra:** Arquiteto separado do Desenvolvedor por uma barreira física/virtual com uma única seta unidirecional.
- **Como ler:** Observe a seta unidirecional através do muro — decisões não chegam com fidelidade e mudanças no código nunca retornam ao arquiteto.
- **Insight:** Entregas unidirecionais em silos garantem erosão arquitetural na entrega iterativa moderna.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-24-1.svg

```text
[Architect -> Characteristics/Style/Components] ===one-way==>|WALL|===> [Developer -> Class/UI/Code]
```

### Figure 24-2 (p. 718, PDF 718) — Fazendo a Arquitetura Funcionar Através da Colaboração
- **O que mostra:** Arquiteto e Desenvolvedor unidos em um único time virtual com setas bidirecionais, laços de Liderança e Mentoria e arcos bidirecionais ligando arquitetura e código.
- **Como ler:** Contraste com a Figura 24-1: o muro desapareceu e o feedback bidirecional contínuo conecta ambos os lados.
- **Insight:** A arquitetura funciona quando arquitetos e desenvolvedores operam como um único time virtual com liderança, mentoria e feedback contínuo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-24-2.svg

```text
[Arch Artifacts] <==> [Virtual Team: Architect <--> Developer (Leadership / Mentoring)] <==> [Dev Artifacts]
```

### Figure 24-3 (p. 720, PDF 720) — Os Limites do Arquiteto Afetam a Capacidade da Equipe de Implementar
- **O que mostra:** Três 'salas': Limites apertados (! -> frustração), Limites frouxos (? -> confusão) e Limites adequados (coração -> equipes eficazes).
- **Como ler:** Compare o tamanho das 'salas' com o resultado emocional/operacional da equipe abaixo de cada caixa.
- **Insight:** Restrições na medida certa dão liberdade para criar bom código sem obrigar devs a reinventar a arquitetura.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-24-3.svg

```text
[Tight: ! Frustration]   [Loose: ? Confusion]   [Appropriate: <3 Effective Teams]
```

### Figure 24-4 (p. 727, PDF 727) — Escala para Medir o Grau de Envolvimento dos Arquitetos com Equipes
- **O que mostra:** Medidor semicircular de +100 (Controlador) a -100 (Poltrona) guiado por cinco fatores de ±20 pontos.
- **Como ler:** Atribua +20 ou -20 a cada fator e some para posicionar a agulha de envolvimento ideal.
- **Insight:** A Liderança Elástica transforma 'quanto devo intervir?' em uma calibração explícita de cinco fatores.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-24-4.svg

```text
Control-freak (+100) <---- +60 -- +20 -- [0] -- -20 -- -60 ----> Armchair (-100)
```

### Figure 24-5 (p. 729, PDF 729) — Grau de Envolvimento para o Cenário 1 (Pontuação = -60)
- **O que mostra:** Agulha apontando para -60 (Novos +20, Pequena 4 -20, Experientes -20, Simples -20, 2 meses -20).
- **Como ler:** Observe como quatro fatores -20 superam um +20, indicando postura leve de facilitação sem atrapalhar.
- **Insight:** Times pequenos e seniores em projetos curtos prosperam quando o arquiteto facilita sem microgerenciar.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-24-5.svg

```text
Scenario 1: +20 - 20 - 20 - 20 - 20 = -60 (Hands-off facilitator)
```

### Figure 24-6 (p. 731, PDF 731) — Grau de Envolvimento para o Cenário 2 (Pontuação = +20)
- **O que mostra:** Agulha apontando para +20 (Conhecem-se bem -20, Grande 12 +20, Maioria júnior +20, Alta complexidade +20, 6 meses -20).
- **Como ler:** Note a agulha levemente voltada ao lado controlador (+20), pedindo mentoria e coaching ativos sem sufocar o time.
- **Insight:** Equipes grandes e majoritariamente juniores em projetos complexos precisam de mentoria diária ativa.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-24-6.svg

```text
Scenario 2: -20 + 20 + 20 + 20 - 20 = +20 (Active mentor & coach)
```

### Figure 24-7 (p. 733, PDF 733) — Lei de Brooks: Tamanho da Equipe Afeta Produtividade Real via Perda de Processo
- **O que mostra:** Esforços coletivos formam o Potencial do Grupo, dividido em Produtividade Real menor e perda para Perda de Processo.
- **Como ler:** Observe o vão pontilhado entre Potencial do Grupo e Produtividade Real — essa diferença é a Perda de Processo.
- **Insight:** Antes de adicionar pessoas a um time com conflitos de merge, crie fluxos de trabalho realmente paralelos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-24-7.svg

```text
[Team] -> [Group Potential] --+--> [Actual Productivity]
                              +--> (Process Loss: coordination & merge conflicts)
```

### Figure 24-8 (p. 736, PDF 736) — Difusão da Responsabilidade: Estrada Rural vs. Rodovia Movimentada
- **O que mostra:** Analogia comparando carro quebrado em estrada rural (time pequeno: todos param) vs. rodovia movimentada (time grande: todos acham que outro já ajudou).
- **Como ler:** Compare a esquerda (propriedade clara) com a direita (responsabilidade diluída e tarefas esquecidas).
- **Insight:** Quando tarefas caem no esquecimento e ninguém sabe quem é o dono, a equipe cresceu demais.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-24-8.svg

```text
[Small Team / Rural Road -> Everyone helps]   vs.   [Oversized Team / Busy Highway -> Everyone assumes someone else helped]
```

### Figure 24-9 (p. 738, PDF 738) — Exemplo de uma Má Lista de Verificação (Passos Sequenciais Dependentes)
- **O que mostra:** Um fluxo sequencial de 5 passos para criar tabela de banco embalado indevidamente como checklist.
- **Como ler:** Note que o passo 5 depende do passo 4 — provando ser procedimento sequencial, não checklist.
- **Insight:** Reserve checklists para itens não sequenciais propensos a esquecimento — nunca procedimentos dependentes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-24-9.svg

```text
BAD Checklist (dependent steps): [ ] Columns -> [ ] Form -> [ ] Permission -> [ ] Submit -> [ ] Verify
```

### Figure 24-10 (p. 742, PDF 742) — Exemplo de Lista de Verificação de Conclusão de Código para Desenvolvedores
- **O que mostra:** Todos os 7 itens independentes de ordem de 'Definição de Pronto' do livro, anotando o que automatizar/remover (setFailure()) vs. manter (@ServiceEntrypoint).
- **Como ler:** Leia cada item e seu selo de automação/sinal à direita.
- **Insight:** Mantenha checklists curtos e de alto sinal: inclua passos óbvios pulados na pressa e automatize + remova tudo que o CI conseguir checar.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-24-10.svg

```text
[ ] Cleanup/format | [ ] Custom validator | [ ] Audit log | [ ] No absorbed exceptions | [ ] Constants | [ ] setFailure() [automate!] | [ ] @ServiceEntrypoint
```

### Figure 24-11 (p. 747, PDF 747) — Fornecendo Orientação para a Pilha em Camadas
- **O que mostra:** Pirâmide em três níveis mapeando autonomia de bibliotecas: Finalidade especial (topo -> Decisão do dev), Objetivo geral (meio -> Aprovação do arquiteto), Framework (base -> Decisão do arquiteto).
- **Como ler:** Leia de cima para baixo da menos invasiva (PDF/código de barras) à mais invasiva (Spring/Hibernate de responsabilidade do arquiteto).
- **Insight:** Uma única pirâmide visual de decisão elimina atritos constantes sobre bibliotecas preservando autonomia dos devs onde o risco é baixo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-24-11.svg

```text
        /\  Special purpose  <- Developer decision
       /  \ General purpose  <- Architect approval
      /____\   Framework     <- Architect decision
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [CONFIRMS] DORA 2025 State of AI-Assisted Software Development (Set 2025): IA é Amplificador — 90% de Adoção com 30% de Baixa Confiança Exige Plataformas e Verificação (2025-09-23)
- **Fonte primária:** https://dora.dev/research/2025/dora-report/ (DORA Research Team (Google Cloud · ~5,000 technology professionals surveyed) · DORA 2025 Annual Report — dora.dev)
- **O que mudou:** Pesquisando quase 5.000 profissionais globalmente, o relatório DORA 2025 encontrou 90% de adoção diária de IA e >80% de ganho individual percebido, mas 30% com pouca ou nenhuma confiança no código gerado. Sua conclusão central — de que a IA atua estritamente como amplificador do sistema organizacional existente (acelerando plataformas sólidas e arquiteturas modulares limpas enquanto amplifica gargalos e instabilidade em sistemas acoplados) — levou ao DORA AI Capabilities Model focado em plataformas internas e verificação disciplinada.
- **Relação com o Cap. 5:** Confirma fortemente os Capítulos 24 e 26 (§26.4 e §26.5): eficácia de equipe, checklists, engenharia de plataforma e práticas automatizadas são um problema sistêmico — plugar assistentes de IA em arquiteturas sem governança amplifica o atrito em vez de curá-lo.
- **Ação prática:** Antes de esperar ROI organizacional de ferramentas de código com IA, invista em fronteiras modulares, funções de aptidão no CI, testes rápidos e plataformas internas bem pavimentadas para que a IA amplifique estabilidade e não retrabalho.
