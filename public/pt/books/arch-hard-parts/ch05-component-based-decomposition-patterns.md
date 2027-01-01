# SAHP Capítulo 5: Padrões de Decomposição Baseada em Componentes

- **Livro:** Arquitetura de Software: As Partes Difíceis (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edição:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Páginas:** pp. 81–130 (PDF 99–148)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts/ch05-component-based-decomposition-patterns
- **Verificação:** 10/10 (2027-01-01) · Ledger 57/77 extracted

> **Resumo direto:** Desmontar com segurança um monólito decomponível é um pipeline disciplinado de seis padrões de refatoração — não fatiamento improvisado de serviços: (1) Identify and Size Components (divida outliers gigantes como Reporting com 33% via contagem de instruções e desvios padrão), (2) Gather Common Domain Components (consolide lógica comum de domínio como Notification só após checar CA), (3) Flatten Components (elimine classes órfãs em namespaces raiz para que cada componente seja um nó-folha), (4) Determine Component Dependencies (plote o radar bola de golfe/basquete/avião filtrando bibliotecas compartilhadas de compilação), (5) Create Component Domains (alinhe namespaces com product owners e trave via ArchUnit) e (6) Create Domain Services (extraia incrementalmente os domínios alinhados para uma Arquitetura Baseada em Serviços).

## §5.1 · Roteiro dos Seis Padrões, Histórias de Arquitetura e Padrão Identify and Size Components (pp. 81–94)

> **Ideia simples:** Não arranque serviços de um monólito às cegas — percorra um pipeline disciplinado de seis padrões de refatoração (Figura 5-1) sustentado por Histórias de Arquitetura, começando por catalogar cada componente lógico e medir seu percentual de instruções e desvios padrão da média para dividir blocos gigantes (como o Reporting de 33% da Sysops Squad) em peças equilibradas antes de qualquer outra etapa.

O Capítulo 5 operacionaliza a Decomposição Baseada em Componentes por meio de seis padrões de refatoração (Figura 5-1, p. 82): (1) Identify and Size Components, (2) Gather Common Domain Components, (3) Flatten Components, (4) Determine Component Dependencies, (5) Create Component Domains e (6) Create Domain Services (produzindo uma Arquitetura Baseada em Serviços, com evolução opcional para Microsserviços nos Capítulos 6–7). Crucialmente, os autores especificam QUANDO os padrões são usados em sequência versus individualmente (p. 82, PDF p. 100): inicialmente, esses padrões são usados juntos em sequência ao migrar uma aplicação monolítica para distribuída, e depois individualmente conforme manutenção é aplicada à aplicação monolítica durante a migração. Para viabilizar refatorações estruturais em sprints ágeis sem confundi-las com limpeza rotineira, os autores introduzem Histórias de Arquitetura (box, p. 84): diferente de User Stories (funcionalidades) ou Technical Debt Stories (limpeza adiada), uma História de Arquitetura captura refatoração estrutural urgente ligada diretamente a uma característica arquitetural ou direcionador de negócio.

O primeiro padrão, Identify and Size Components, inventaria todos os componentes lógicos (identificados por namespaces, pacotes ou diretórios) em uma matriz de 5 colunas (Tabela 5-1, pp. 84–86): Nome do componente (autodescritivo — evite nomes vagos como 'Ticket Manager'), Namespace do componente, Percentual das instruções totais, total de Instruções (Statements) e Arquivos (Files). Por que Instruções em vez de número de arquivos-fonte, classes ou linhas de código (LOC)? A justificativa exata do livro (p. 84, PDF p. 102) é que número de arquivos, classes e LOC NÃO são boas métricas 'porque cada programador projeta classes, métodos e funções de forma diferente'. Uma instrução (statement) é definida como uma única ação completa executada no código-fonte, geralmente terminada por caractere especial: ponto e vírgula em linguagens como Java, C, C++, C#, Go e JavaScript, ou quebra de linha (newline) em linguagens como F#, Python e Ruby (pp. 84–85). Regras de dimensionamento e refatoração (pp. 85–87): em geral, o tamanho dos componentes deve ficar entre 1 e 2 desvios padrão da média, com percentuais relativamente equilibrados; a coluna Files diz pouco sobre o tamanho geral, mas revela problemas estruturais de classes — por exemplo, um componente com 18.409 instruções em apenas 2 arquivos é forte candidato a refatoração em classes menores e mais contextuais (p. 86). Ao redimensionar um componente grande, use decomposição funcional ou DDD para identificar subdomínios; contudo, se NÃO existirem subdomínios claros dentro de um componente grande, a regra explícita é: 'deixe o componente como está' (leave the component as is, p. 87).

Três funções de aptidão holísticas automatizadas em CI/CD governam esse padrão continuamente (pp. 87–89): (1) Exemplo 5-1 mantém o datastore de inventário de componentes e alerta quando desenvolvedores adicionam ou removem componentes; (2) Exemplo 5-2 alerta quando qualquer componente excede um teto percentual configurável — a orientação exata de escala do livro (p. 88, PDF p. 106) é: para uma aplicação relativamente pequena com apenas 10 componentes, ~30% identifica bem um outlier grande demais, enquanto para uma aplicação grande com 50 componentes, ~10% é mais apropriado; e (3) Exemplo 5-3 alerta quando qualquer componente ultrapassa um limite de desvios padrão da média (exemplo >3 desvios padrão) usando a fórmula exata do desvio padrão amostral s = sqrt((1/(N-1)) * soma((x_i - x_barra)^2)) e média x_barra = (1/N) * soma(x_i). Na Saga Sysops Squad (terça, 2 nov, 09:12), Addison inventaria os 18 componentes somando 82.931 instruções (Tabela 5-2) e detecta Reporting (ss.reporting) em 33% (27.765 instruções, 162 arquivos — Figura 5-2). Com Sydney via História de Arquitetura, dividem ss.reporting em quatro componentes equilibrados cobrindo seus subtipos exatos (pp. 91–92): Reporting Shared (7%, 5.309 instruções, 20 arquivos — utilitários, calculadoras, queries compartilhadas, distribuição, formatadores), Ticket Reports (8%, 6.955 instruções, 58 arquivos — demografia, volume diário/semanal/mensal, tempo de resolução), Expert Reports (9%, 7.734 instruções, 48 arquivos — utilização e distribuição de especialistas) e Financial Reports (9%, 7.767 instruções, 36 arquivos — custo de reparo, custo de especialista, lucro), transformando ss.reporting em subdomínio com 21 componentes (Tabela 5-3, Figura 5-3).

### Princípio: Inventarie e Redimensione Componentes Antes de Extrair Qualquer Serviço
- **Regra:** Meça cada componente por quantidade de instruções, percentual da base e desvios padrão da média — e divida outliers gigantes dentro do monólito antes de analisar dependências ou extrair serviços.
- **Por que vale:** Extrair um componente gigante com múltiplas responsabilidades (como Reporting com 33%) apenas desloca um mini-monólito através da rede, inflando o acoplamento e distorcendo todas as métricas seguintes.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Apresenta o fluxo de seis padrões de decomposição baseada em componentes (Figura 5-1, p. 83) e distingue Histórias de Arquitetura de User Stories e Technical Debt Stories (box, p. 84).
- Define a tabela de inventário de 5 colunas (Tabela 5-1, pp. 85–86), rejeita contagem de arquivos/classes/LOC porque 'cada programador projeta classes, métodos e funções de forma diferente', define instruções via ponto e vírgula (Java, C, C++, C#, Go, JS) vs. quebra de linha (F#, Python, Ruby), especifica meta de 1–2 SD, pista da coluna Files (18.409 instruções em 2 arquivos), regra 'deixe o componente como está' sem subdomínios claros (p. 87) e calibração de ~30% para 10 componentes vs. ~10% para 50 componentes (p. 88).
- Fornece pseudocódigo exato para três funções de aptidão em CI/CD: rastreamento de inventário (Exemplo 5-1, p. 87), teto de >10% (Exemplo 5-2, p. 88) e >3 desvios padrão da média com fórmulas exatas de média e desvio padrão amostral (Exemplo 5-3, pp. 88–89).
- Percorre a Saga Sysops Squad (2 nov, 09:12): 18 componentes / 82.931 instruções (Tabela 5-2, p. 90), Reporting em 33% / 27.765 instruções / 162 arquivos (Figura 5-2, p. 91), dividido com Sydney em 4 componentes equilibrados (Tabela 5-3 e Figura 5-3, pp. 92–93).

**Inferência:**
- Note que na Tabela 5-2, a média dos 18 componentes é 4.607 instruções e o desvio padrão amostral é ~6.036 — logo Reporting (27.765) fica a 3,84 desvios padrão acima da média, disparando SIMULTANEAMENTE as funções de aptidão de >10% (Exemplo 5-2) e >3 desvios padrão (Exemplo 5-3).

*O blueprint de código abaixo reproduz a lógica exata dos Exemplos 5-1, 5-2 e 5-3 mais as equações exatas de média e desvio padrão amostral das pp. 87–89.*

### Exemplo Prático (Criado): Três Funções de Aptidão de Governança (Exemplos 5-1, 5-2 e 5-3) + Equações de Desvio Padrão
- **Cenário:** Addison automatiza a governança de inventário e tamanho de componentes no pipeline CI/CD da Sysops Squad para que componentes gigantes como Reporting (33%, 27.765 instruções) nunca voltem a surgir silenciosamente.
- **Implementação:** Execute as três funções de aptidão holísticas no deploy: diff de inventário (Ex. 5-1), limite percentual >10% (Ex. 5-2) e limite de desvio padrão >3 (Ex. 5-3).

```text
# Example 5-1: Maintain component inventory (p. 87)
LIST prior_list   = read_from_datastore()
LIST current_list = identify_components(root_directory)
LIST added_list   = find_added(current_list, prior_list)
LIST removed_list = find_removed(current_list, prior_list)
IF added_list NOT EMPTY   { add_to_datastore(added_list);      send_alert(added_list) }
IF removed_list NOT EMPTY { remove_from_datastore(removed_list); send_alert(removed_list) }

# Example 5-2: Component size <= 10% of overall codebase (p. 88)
LIST component_list = identify_components(root_directory)
total_statements    = accumulate_statements(root_directory)
FOREACH component IN component_list {
  percent = accumulate_statements(component) / total_statements
  IF percent > .10 { send_alert(component, percent) }
}

# Example 5-3: Component size <= 3 standard deviations from mean (pp. 88-89)
# Equations:  mean x_bar = (1/N) * sum(x_i)
#             std_dev s  = sqrt( (1/(N-1)) * sum((x_i - x_bar)^2) )
mean    = total_statements / num_components
std_dev = square_root(square_diff_sum / (num_components - 1))
FOREACH component, size IN component_size_map {
  num_std_devs = absolute_value(size - mean) / std_dev
  IF num_std_devs > 3 { send_alert(component, num_std_devs) }
}
```

- **Resultado:** Detecta automaticamente o outlier Reporting da Sysops Squad (33%, 3,84 desvios padrão) e verifica que todos os componentes pós-divisão (Reporting Shared 7%, Ticket 8%, Expert 9%, Financial 9%) ficam abaixo de 10%.

### Como Aplicar
1. Percorra a árvore de diretórios/namespaces para montar o Inventário de Componentes de 5 colunas (Nome, Namespace, Percentual, Instruções, Arquivos).
2. Renomeie componentes vagos (como *Manager ou *Utils) para deixar clara a responsabilidade de domínio.
3. Sinalize componentes acima de >10% da base ou >3 desvios padrão da média, além de fatias minúsculas de 1–2% possivelmente fragmentadas demais.
4. Escreva uma História de Arquitetura (ligada a um direcionador concreto de negócio/arquitetura) para dividir componentes gigantes em subcomponentes coesos sob um namespace de subdomínio.
5. Conecte os Exemplos 5-1, 5-2 e 5-3 no CI/CD como funções de aptidão holísticas automatizadas.
- **Onde usar:** Sempre como Passo 1 da Decomposição Baseada em Componentes quando a análise de decomponibilidade do Capítulo 4 confirmar que o monólito tem componentes definíveis.
- **Quando NÃO usar:** Pule a Decomposição Baseada em Componentes se o código for uma Grande Bola de Lama sem namespaces/componentes definíveis — use Tactical Forking (Cap. 4) ou reescrita limpa.
- **Verificação:** A soma das instruções de todos os componentes catalogados bate com o total da aplicação (ex.: 82.931 na Sysops Squad). · Nenhum componente excede o teto percentual escolhido (ex.: 10%) ou limite de desvio padrão sem exceção arquitetural explícita. · Toda divisão de componente gigante converte o antigo namespace (ex.: ss.reporting) em um subdomínio sem código direto.

### Trade-Offs e Erros Comuns
- **Ganhos vs. Custos e Critério de Decisão** GANHOS: Métricas objetivas de linha de base (instruções, percentual, meta de 1–2 desvios padrão) substituem achismos sobre partes inchadas do monólito.; Histórias de Arquitetura garantem priorização na sprint ao ligar refatoração a direcionadores de negócio em vez de 'dívida técnica'.; Checagens de desvio padrão adaptam-se automaticamente conforme a base evolui.. CUSTOS: Limites percentuais fixos precisam ser calibrados ao número de componentes (ex.: ~30% serve para uma aplicação pequena de 10 componentes, enquanto ~10% serve para uma grande de 50 componentes, p. 88).; Muitas ferramentas estáticas contam instruções por arquivo mas não agregam por componente, exigindo pós-processamento manual ou automatizado (p. 85).; Dividir um componente gigante exige esforço real (e quando não existem subdomínios claros, deixe o componente como está, p. 87).. CRITÉRIO DE DECISÃO: Calibre o teto percentual à escala da aplicação (30% com 10 componentes vs. 10% com 50 componentes) e combine com governança por desvio padrão (alerta >3 SD no Ex. 5-3; meta de 1–2 SD) mais inspeção da coluna Files (ex.: 18.409 instruções em 2 arquivos).
- [Erro comum] Medir tamanho de componente por número de arquivos, classes ou linhas de código (LOC) — que falham porque cada programador projeta classes, métodos e funções de forma diferente (p. 84) — ou ignorar alertas na coluna Files como 18.409 instruções em 2 arquivos (p. 86).
- [Erro comum] Rotular trabalho de decomposição estrutural como 'Histórias de Dívida Técnica', fazendo product owners adiarem eternamente atrás de features.
- [Erro comum] Manter nomes vagos como TicketManager ou CoreHelper, escondendo acúmulo de múltiplas responsabilidades.

### Links
- [applies] **fundamentos-arq/ch06-measuring-governing-architecture**: Aplica diretamente as funções de aptidão holísticas automatizadas em CI/CD do FSA2 ao inventário e limites de tamanho de componentes.
- [connects] **arch-hard-parts/ch04-architectural-decomposition**: Executa o ramo de Decomposição Baseada em Componentes selecionado pela árvore de decisão de decomponibilidade do Capítulo 4 (Figura 4-1).

- **Termos de busca:** component-based decomposition identify and size components architecture stories statements vs LOC standard deviation fitness function ss.reporting 82931 statements Example 5-1 Example 5-2 Example 5-3

---

## §5.2 · Padrão Gather Common Domain Components (Trade-Off Consolidação vs. Acoplamento) (pp. 94–101)

> **Ideia simples:** Antes de transformar componentes em serviços, procure capacidades de domínio duplicadas (como auditoria ou notificação ao cliente) espalhadas em diferentes namespaces — não infraestrutura técnica como logging — e pese a eliminação de duplicação contra o aumento resultante do acoplamento aferente (CA) no componente consolidado.

O Passo 2 do pipeline — Gather Common Domain Components — identifica funcionalidades de negócio/domínio duplicadas espalhadas por múltiplos componentes e decide se vale consolidá-las em um único componente compartilhado (que pode virar biblioteca compartilhada ou serviço compartilhado depois). Crucialmente, os autores definem a distinção exata de escopo (p. 94, PDF p. 112): funcionalidade compartilhada de DOMÍNIO faz parte da lógica de processamento de negócio (como notificação, formatação de dados e validação de dados) e é comum a APENAS ALGUNS PROCESSOS, enquanto funcionalidade compartilhada de INFRAESTRUTURA tem natureza operacional (como logging, coleta de métricas e segurança) e é comum a TODOS OS PROCESSOS. Duas pistas práticas de identificação (pp. 94–95): (1) Classes compartilhadas ou hierarquia de herança comum usada por vários componentes — exemplificada pela classe SMTPConnection usada por cinco classes em namespaces distintos, sinalizando lógica duplicada de notificação por e-mail; e (2) Nomes-folha repetidos nos namespaces — ilustrados por Ticket Auditing (penultimate.ss.ticket.audit), Billing Auditing (penultimate.ss.billing.audit) e Survey Auditing (penultimate.ss.survey.audit) consolidando-se em penultimate.ss.shared.audit.

Duas funções de aptidão automatizadas auxiliam a revisão manual continuamente (pp. 95–97): (1) Exemplo 5-4 inspeciona o último nó (nome-folha) de cada namespace e alerta quando dois ou mais componentes compartilham o mesmo nome-folha, usando arquivo/datastore de exclusão para silenciar falsos positivos que NÃO são lógica comum de domínio — exemplificados especificamente por múltiplos namespaces terminando em .calculate ou .validate (p. 95, PDF p. 113); e (2) Exemplo 5-5 varre nomes de arquivos-fonte em todos os componentes e alerta sempre que o mesmo arquivo aparece em mais de um componente (também com lista de exclusão). Nenhuma heurística é 100% infalível, logo a revisão arquitetural segue essencial.

Na Saga Sysops Squad (sexta-feira, 5 de novembro, 10:34), Addison analisa a Tabela 5-3 e identifica três componentes de notificação com código duplicado de envio ao cliente (Tabela 5-4, Figura 5-4): Customer Notification (ss.customer.notification — notificação geral), Ticket Notify (ss.ticket.notify — avisar que o especialista está a caminho) e Survey Notify (ss.survey.notify — enviar e-mail de pesquisa). Quando Austen levanta uma objeção arquitetural precisa — consolidar pode disparar o acoplamento de entrada —, Addison conduz uma análise explícita de trade-off de Acoplamento Aferente (CA): antes da consolidação (Tabela 5-5), Customer Notification tem CA=2 (Billing Payment, Support Contract), Ticket Notify tem CA=2 (Ticket, Ticket Route) e Survey Notify tem CA=1 (Survey); após consolidar em Notification (ss.notification, Tabela 5-6), CA passa a 5 (todos os cinco chamadores). Como o acoplamento aferente total do sistema para notificação permaneceu constante em 5 (sem multiplicar) e um único dono simplifica mudanças de templates/canais, ambos aprovam a consolidação em ss.notification, reduzindo o monólito de 21 para 19 componentes (Figura 5-5, Tabela 5-7).

### Princípio: Verifique o Acoplamento Aferente (CA) Antes de Consolidar Lógica Comum de Domínio
- **Regra:** Consolide funcionalidades duplicadas de domínio somente após medir o acoplamento aferente (CA) antes e depois e confirmar que o componente compartilhado único não virará um gargalo hiperacoplado.
- **Por que vale:** Obedecer cegamente ao DRY entre fronteiras de domínio troca duplicação de código por acoplamento forte de entrada (fan-in); quantificar CA torna o trade-off visível antes de refatorar.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Define lógica compartilhada de domínio (processamento de negócio como notificação, formatação, validação — comum a APENAS ALGUNS processos) vs. infraestrutura (operacional como logging, métricas, segurança — comum a TODOS os processos), traz a pista da classe/herança compartilhada SMTPConnection em 5 classes, o exemplo exato de .audit (penultimate.ss.{ticket,billing,survey}.audit -> penultimate.ss.shared.audit) e os falsos positivos .calculate / .validate na lista de exclusão (pp. 94–95).
- Fornece pseudocódigo para detecção de nós-folha duplicados com lista de exclusão em datastore (Exemplo 5-4, pp. 95–96) e detecção de arquivos-fonte duplicados entre componentes (Exemplo 5-5, pp. 96–97).
- Documenta a Saga Sysops Squad (5 nov, 10:34): 3 componentes duplicados de notificação (Tabela 5-4, Figura 5-4), preocupação de Austen com acoplamento, análise CA antes/depois 2+2+1 -> 5 (Tabelas 5-5 e 5-6, p. 99) e resultado consolidado de 19 componentes (Figura 5-5, Tabela 5-7, pp. 100–101).

**Inferência:**
- Note por que a checagem de CA de Addison e Austen importa ainda mais adiante no Capítulo 5 e no Capítulo 8: um componente ss.notification consolidado com CA=5 acabará em um serviço Shared (ou biblioteca compartilhada), significando que cada mudança em seu contrato impacta 5 chamadores entre Billing, Support Contract, Ticket e Survey.

*O blueprint abaixo reproduz a lógica exata dos Exemplos 5-4 e 5-5 (pp. 95–97) junto à contagem exata de consolidação de CA das Tabelas 5-5 e 5-6 (p. 99).*

### Exemplo Prático (Criado): Funções de Aptidão de Folhas e Arquivos Duplicados (Exemplos 5-4 e 5-5) + Auditoria de CA em Notification
- **Cenário:** Detectar responsabilidades de domínio duplicadas entre namespaces e auditar se unir três componentes de notificação da Sysops Squad degrada o acoplamento geral.
- **Implementação:** Execute os Exemplos 5-4 e 5-5 para revelar duplicatas candidatas e então tabele CA antes/depois antes de aprovar a consolidação.

```text
# Example 5-4: Find common namespace leaf node names (pp. 95-96)
LIST excluded_leaf_node_list = read_datastore()
FOREACH component IN identify_components(root_directory) {
  leaf_name = get_last_node(component)
  IF leaf_name IN leaf_node_list AND leaf_name NOT IN excluded_leaf_node_list {
    ADD component TO common_component_list
  } ELSE { ADD leaf_name TO leaf_node_list }
}
IF common_component_list NOT EMPTY { send_alert(common_component_list) }

# Example 5-5: Find common source files across components (pp. 96-97)
FOREACH source_file IN source_file_list {
  count = number_of_components_containing(source_file, component_source_file_map)
  IF count > 1 AND source_file NOT IN excluded_source_file_list {
    ADD source_file TO common_source_file_list
  }
}
IF common_source_file_list NOT EMPTY { send_alert(common_source_file_list) }

# Sysops Squad CA Trade-Off Audit (Tables 5-5 & 5-6, p. 99):
#   BEFORE: Customer Notification (CA=2) + Ticket Notify (CA=2) + Survey Notify (CA=1) => Total CA = 5
#   AFTER:  Notification (ss.notification) => CA = 5 (Billing Payment, Support Contract, Ticket, Ticket Route, Survey)
```

- **Resultado:** A consolidação elimina código triplicado de notificação ao cliente mantendo o acoplamento aferente agregado estável em CA = 5.

### Como Aplicar
1. Varra o inventário de componentes procurando nomes-folha repetidos (.notify, .audit, .export) e nomes de arquivos-fonte repetidos (Exemplos 5-4 e 5-5).
2. Filtre infraestrutura operacional (logging, monitoramento, segurança genérica) — foque estritamente em lógica compartilhada de domínio.
3. Inspecione o código-fonte dos componentes candidatos para confirmar duplicação funcional real e não mera coincidência de nomes.
4. Meça o Acoplamento Aferente (CA) antes e depois no componente consolidado proposto.
5. Se CA permanecer gerenciável, crie uma História de Arquitetura para unificar em um só componente; se CA disparar demais ou os contextos divergirem, mantenha a duplicação intencionalmente e registre exclusões no datastore da função de aptidão.
- **Onde usar:** Logo após o Passo 1 (Identify & Size) para que componentes de domínio duplicados sejam unificados antes do achatamento e análise de dependências.
- **Quando NÃO usar:** Não consolide quando dois componentes com o mesmo nome representam contextos delimitados genuinamente distintos (ex.: Cliente em Faturamento vs. Cliente em Logística) ou quando a fusão cria um gargalo massivo de fan-in (CA=20+).
- **Verificação:** Tabela de CA antes/depois documentada para cada componente consolidado. · Não-duplicatas intencionais adicionadas às listas de exclusão do datastore para que os Exemplos 5-4 e 5-5 não gerem fadiga de falsos positivos. · Inventário de componentes atualizado (ex.: Sysops Squad reduzida de 21 para 19 componentes na Tabela 5-7).

### Trade-Offs e Erros Comuns
- **Ganhos vs. Custos e Critério de Decisão** GANHOS: Elimina regras de domínio e correções de bugs duplicadas em múltiplos componentes.; Estabelece um único lar consistente para capacidades transversais de domínio (ex.: notificações ao cliente) antes da extração de serviços.; Reduz a contagem total de componentes e evita criar três serviços quase idênticos depois.. CUSTOS: Concentra acoplamento aferente (CA) em um único componente compartilhado, aumentando o raio de impacto de mudanças de contrato.; Introduz uma decisão futura de reuso (biblioteca compartilhada vs. serviço compartilhado — Capítulo 8) quando os serviços ficarem distribuídos.; Funções de aptidão baseadas em nomes (Ex. 5-4 e 5-5) podem deixar passar código funcionalmente idêntico escondido sob nomes de classes diferentes.. CRITÉRIO DE DECISÃO: Consolide quando o comportamento de domínio é realmente compartilhado, evolui sob uma única política e o CA resultante permanece modesto; duplique intencionalmente quando contextos delimitados evoluem de forma independente ou o CA criaria um ímã central de acoplamento.
- [Erro comum] Consolidar lógica comum de domínio sem checar se o CA transforma o novo componente em um ponto único de falha/acoplamento.
- [Erro comum] Misturar bibliotecas técnicas de infraestrutura (logging, serialização) com componentes compartilhados de domínio durante o Passo 2.
- [Erro comum] Tratar alertas dos Exemplos 5-4/5-5 como ordens automáticas de refatoração em vez de sinais arquiteturais verificados por humanos.

### Links
- [connects] **arch-hard-parts/ch08-reuse-patterns**: Componentes consolidados no Capítulo 5 alimentam diretamente a análise de trade-offs do Capítulo 8 entre Replicação de Código, Bibliotecas Compartilhadas, Serviços Compartilhados e Sidecars.
- [applies] **pragmatic-programmer/ch02-a-pragmatic-approach**: Modera o DRY ingênuo ('Don't Repeat Yourself') ao demonstrar que, em arquitetura distribuída, independência de contextos delimitados frequentemente supera eliminar duplicação superficial.

- **Termos de busca:** gather common domain components afferent coupling CA ss.notification Customer Notification Ticket Notify Survey Notify Example 5-4 Example 5-5 domain vs infrastructure logic

---

## §5.3 · Padrão Flatten Components (Regra do Nó-Folha, Classes Órfãs e Achatamento Para Baixo vs. Para Cima) (pp. 101–111)

> **Ideia simples:** Defina um componente estritamente como nó-folha de namespace — nunca aninhe código-fonte dentro de namespaces pais ('raiz') que também tenham subcomponentes filhos. Elimine toda 'classe órfã' colapsando um filho trivial para baixo no pai ou elevando as classes órfãs do pai para cima em novos componentes-folha irmãos (incluindo uma folha dedicada .shared/.sharedcode para utilitários compartilhados).

Quando componentes são empilhados sobre outros componentes — criando 'colinas' visuais de namespaces (Figura 5-6) — a extração de serviços falha porque as fronteiras ficam ambíguas: ss.survey e ss.survey.templates deveriam virar um serviço ou dois? O Passo 3 (Flatten Components) resolve esse dilema com um invariante estrutural nítido: um componente é APENAS o último nó (nó-folha) de uma árvore de namespaces/diretórios. Qualquer namespace pai estendido por filhos (como ss.survey ou ss.ticket) é um namespace raiz (subdomínio), e quaisquer arquivos-fonte residindo diretamente nesse namespace raiz são classes órfãs (Tabela 5-8, Figura 5-6).

Existem exatamente duas formas de eliminar classes órfãs: (1) Achatar para baixo — colapsar as classes do namespace filho no pai para torná-lo um único componente nó-folha (Figura 5-7, movendo .templates para .survey); ou (2) Achatar para cima — mover as classes órfãs do namespace raiz para novos componentes-folha irmãos (Figura 5-8, criando .create e .process ao lado de .templates para que .survey vire um subdomínio puro sem código). Crucialmente, código compartilhado (interfaces, classes abstratas, utilitários) deixado no namespace raiz (Figura 5-9) AINDA é considerado classe órfã e deve ir para seu próprio componente-folha (ex.: ss.survey.shared, Figura 5-10). Escolher um nome-folha exclusivo não usado no domínio — como .sharedcode ou .commoncode — habilita DUAS métricas críticas de viabilidade da migração (p. 106, PDF p. 124): (a) Percentual de código compartilhado na aplicação: por exemplo, se a soma das instruções em todos os namespaces terminados em .sharedcode atingir 45% do código total, migrar para arquitetura distribuída provavelmente resultará em excesso de bibliotecas compartilhadas e virará um pesadelo de manutenção por dependências; e (b) Quantidade total de componentes terminados em .sharedcode: indica ao arquiteto quantas bibliotecas compartilhadas (JAR, DLL etc.) ou serviços compartilhados resultarão da quebra do monólito.

O Exemplo 5-6 fornece a função de aptidão automatizada em CI/CD que governa essa regra: percorra cada nó de cada namespace de componente e alerte sempre que qualquer nó não-folha contiver código-fonte (p. 107). Na Saga Sysops Squad (quarta-feira, 10 de novembro, 11:10), Addison audita a Tabela 5-7 e sinaliza dois namespaces raiz contendo classes órfãs (Figura 5-11, Tabela 5-9): Ticket (ss.ticket — 45 arquivos órfãos, 7.009 instruções, acima de Ticket Assign e Ticket Route) e Survey (ss.survey — 5 arquivos órfãos, 2.204 instruções, acima de Survey Templates com 7 arquivos / 1.672 instruções). Colaborando com Sydney, Addison aplica AMBAS as estratégias conforme o contexto: (a) para Ticket, alta complexidade e mudanças frequentes em Ticket Assign justificam achatar PARA CIMA — elevando os 45 arquivos órfãos em três novos componentes-folha (Ticket Shared ss.ticket.shared, Ticket Maintenance ss.ticket.maintenance, Ticket Completion ss.ticket.completion) ao lado de Ticket Assign e Ticket Route (Tabela 5-10); (b) para Survey, baixa volatilidade e uma conversa com Skyler (o dev que criou ss.survey.templates apenas porque 'pareceu uma boa ideia na época') justificam achatar PARA BAIXO — trazendo os 7 arquivos de template para ss.survey e removendo ss.survey.templates (Tabela 5-11). O resultado (Figura 5-12, Tabela 5-12) são 20 componentes nó-folha completamente planos, com zero classes órfãs.

### Princípio: O Invariante do Componente Nó-Folha (Zero Código em Namespaces Raiz)
- **Regra:** Código-fonte pode residir APENAS em namespaces nó-folha — nunca em namespaces pais/raiz que possuam subpacotes, nem mesmo para interfaces compartilhadas ou classes utilitárias.
- **Por que vale:** Uma topologia plana de nós-folha garante mapeamento unívoco 1:1 de caminhos de diretório para componentes arquiteturais, tornando dimensionamento automatizado, grafos de dependência e extração de serviços determinísticos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Define componentes nó-folha, namespaces raiz e classes órfãs com o exemplo de Survey (Tabela 5-8, Figura 5-6, pp. 102–103).
- Ilustra tanto o achatamento para baixo (Figura 5-7, p. 104) quanto para cima (Figura 5-8, p. 105), determinando explicitamente que código compartilhado em namespaces raiz ainda é órfão (Figura 5-9, p. 105) e recomendando nós-folha dedicados .shared / .sharedcode / .commoncode para métricas automatizadas de percentual de código compartilhado (Figura 5-10, p. 106).
- Fornece o pseudocódigo do Exemplo 5-6 alertando sempre que um nó não-folha contém arquivos-fonte (p. 107).
- Percorre a Saga Sysops Squad (10 nov, 11:10): Ticket (45 arquivos, 7.009 instruções) elevado em 3 novos componentes (Ticket Shared, Maintenance, Completion) com Sydney (Tabelas 5-9 e 5-10), Survey Templates (7 arquivos, 1.672 instruções criado por Skyler) colapsado para baixo em ss.survey (Tabela 5-11), resultando em 20 componentes planos (Figura 5-12, Tabela 5-12, pp. 108–111).
- Especifica duas métricas de viabilidade via sufixo exclusivo (.sharedcode / .commoncode, p. 106, PDF p. 124): (1) percentual total de instruções compartilhadas (alertando que 45% prevê um pesadelo de dependências de bibliotecas compartilhadas) e (2) número de componentes terminados em .sharedcode (prevendo quantas bibliotecas JAR/DLL ou serviços compartilhados resultarão).

**Inferência:**
- A fala de Skyler ('Pareceu uma boa ideia na época') ilustra como subempacotamento ad-hoc por desenvolvedores cria silenciosamente colinas artificiais de componentes que inflam a complexidade arquitetural se não houver governança pelo Exemplo 5-6.

*O blueprint abaixo reproduz o Exemplo 5-6 (p. 107) e contrasta os resultados de achatamento para cima (Ticket) e para baixo (Survey) da Sysops Squad nas Tabelas 5-10 e 5-11.*

### Exemplo Prático (Criado): Função de Aptidão de Namespace Raiz (Exemplo 5-6) + Achatamento Para Cima (Ticket) vs. Para Baixo (Survey)
- **Cenário:** Garantir o invariante de nó-folha na Sysops Squad e resolver classes órfãs em ss.ticket (45 arquivos) e ss.survey (5 arquivos).
- **Implementação:** Execute o Exemplo 5-6 na base, entreviste desenvolvedores sobre volatilidade e motivos dos subpacotes, e achate Ticket para cima enquanto achata Survey para baixo.

```text
# Example 5-6: Find source code in non-leaf (root) namespaces (p. 107)
LIST component_list = identify_components(root_directory)
FOREACH component IN component_list {
  LIST component_node_list = get_nodes(component)
  FOREACH node IN component_node_list {
    IF contains_code(node) AND NOT last_node(component_node_list) {
      send_alert(component)
    }
  }
}

# Sysops Squad Flattening Decisions (Tables 5-9, 5-10, 5-11, 5-12):
#   1. UPWARD (high complexity & volatility in Ticket Assign):
#      ss.ticket (45 orphaned files) -> ss.ticket.shared, ss.ticket.maintenance, ss.ticket.completion
#      (alongside existing ss.ticket.assign & ss.ticket.route => 5 flat leaf nodes)
#   2. DOWNWARD (low churn; Skyler created .templates without strong reason):
#      ss.survey.templates (7 files) folded into ss.survey (5 files) => 1 flat leaf node (12 files)
```

- **Resultado:** Produz 20 componentes nó-folha limpos e planos (Tabela 5-12), prontos para mapeamento preciso de dependências no Passo 4.

### Como Aplicar
1. Execute o Exemplo 5-6 (ou inspecione caminhos de diretório) para listar todo namespace raiz que contenha arquivos-fonte e também tenha namespaces filhos.
2. Para cada namespace raiz sinalizado, verifique tamanho, frequência de mudança e motivo original dos subpacotes filhos.
3. Se o subpacote for pequeno, estável e sem motivo de deploy independente, achate PARA BAIXO (unifique o filho no pai).
4. Se o código órfão no pai for grande ou os subcomponentes tiverem volatilidade/escala distintas, achate PARA CIMA (mova o código órfão para novos componentes-folha coesos).
5. Mova quaisquer interfaces/helpers compartilhados do namespace raiz para um nó-folha dedicado com nome consistente (ex.: .sharedcode ou .commoncode) e rode o Exemplo 5-6 novamente até zerar alertas.
- **Onde usar:** Como Passo 3 da Decomposição Baseada em Componentes, logo após consolidar componentes comuns de domínio e estritamente ANTES de gerar grafos de dependência.
- **Quando NÃO usar:** Não achate para cima gerando dezenas de componentes-folha minúsculos de 1–2 arquivos; mantenha o equilíbrio de tamanho do Passo 1 para não criar nanocomponentes.
- **Verificação:** Exemplo 5-6 reporta zero namespaces não-folha contendo arquivos-fonte. · Nenhuma interface compartilhada ou classe utilitária permanece estacionada em namespaces raiz/subdomínio. · Cada namespace no inventário atualizado (Tabela 5-12) é um nó-folha verdadeiro.

### Trade-Offs e Erros Comuns
- **Ganhos vs. Custos e Critério de Decisão** GANHOS: Elimina ambiguidade sobre fronteiras de componentes e viabiliza grafos de dependência precisos.; Nós-folha dedicados .sharedcode/.commoncode tornam o acoplamento de código compartilhado diretamente mensurável como percentual do monólito.; Evita confusão de 'serviços aninhados' durante a extração posterior de serviços.. CUSTOS: Exige modificar declarações de pacotes/namespaces e imports nos arquivos existentes (e testes).; Achatar para cima aumenta a contagem total de componentes (Sysops Squad foi de 19 para 20), gerando mais nós para governar.. CRITÉRIO DE DECISÃO: Escolha achatamento para baixo para subpacotes pequenos, estáveis e divididos artificialmente; escolha achatamento para cima para namespaces raiz grandes, voláteis e com múltiplas responsabilidades.
- [Erro comum] Isentar 'apenas interfaces e DTOs' da regra do nó-folha e deixá-los em namespaces raiz (Figura 5-9).
- [Erro comum] Preservar subpacotes legados apenas por inércia ('pareceu uma boa ideia na época') sem verificar volatilidade ou justificativa de negócio.
- [Erro comum] Executar análise de dependências em 'colinas' não achatadas, borrando o acoplamento entre pai e filho.

### Links
- [applies] **clean-architecture/ch13-component-cohesion**: Aplica os princípios de Fechamento Comum (CCP) e Reuso Comum (CRP) ao decidir se colapsa subpacotes para baixo ou eleva classes órfãs para cima.
- [applies] **aposd/ch04-modules-should-be-deep**: Achatar subpacotes rasos artificiais como ss.survey.templates alinha-se ao alerta de Ousterhout contra módulos rasos que adicionam complexidade sem esconder complexidade real.

- **Termos de busca:** flatten components leaf node root namespace orphaned classes flatten upward flatten downward sharedcode Example 5-6 ss.ticket.shared Skyler

---

## §5.4 · Padrão Determine Component Dependencies (Radar Bola de Golfe / Basquete / Avião e Governança) (pp. 111–120)

> **Ideia simples:** Ignore dependências bagunçadas DENTRO de um componente e mapeie APENAS dependências entre componentes (Exemplo 5-7) para responder a três perguntas executivas — migrar é viável, o esforço é bola de golfe / bola de basquete / avião comercial, e devemos refatorar ou reescrever? Filtre bibliotecas compartilhadas de compilação (que continuam bibliotecas, não serviços remotos) para enxergar o verdadeiro acoplamento de domínio em runtime.

O Passo 4 (Determine Component Dependencies) responde às três perguntas que stakeholders sempre fazem antes de financiar uma migração de monólito (p. 111): (1) É viável desmontar a aplicação monolítica existente? (2) Qual é o nível aproximado de esforço total? (3) Isso será uma refatoração do código existente ou uma reescrita? Crucialmente, apenas dependências ENTRE componentes importam aqui (ex.: Exemplo 5-7, onde ss.survey.CustomerSurvey chama ss.notification.CustomerNotification.send — dependência eferente para Survey e aferente para Notification); classes emaranhadas DENTRO de um mesmo componente não atrapalham a extração porque o componente inteiro se move junto.

Visualizar a matriz de dependências de componentes como um grafo circular funciona como radar arquitetural (pp. 113–116), expresso na escala pragmática de um CIO — bola de golfe, bola de basquete ou avião comercial (e se for avião, se é um jato regional Embraer 190 ou um Boeing 787 Dreamliner!): (a) Figura 5-13 (Bola de golfe): dependências mínimas (1 linha em 18 componentes) -> Viável: Sim / Esforço: Bola de golfe / Estratégia: Refatoração; (b) Figura 5-14 (Bola de basquete): acoplamento assimétrico pesado -> Viável: Talvez / Esforço: Bola de basquete / Estratégia: Refatoração mista + reescrita localizada; (c) Figura 5-15 (Avião): teia densa todos-com-todos -> Viável: Não / Esforço: Avião / Estratégia: Reescrita total. Refatoração de dependências por divisão de componente (p. 116, PDF p. 134): analisar acoplamento aferente (CA), eferente (CE) e total (CT = CA + CE) revela oportunidades concretas de refatoração ANTES de separar serviços. Muitas vezes, dividir um componente PODE REDUZIR seu nível de acoplamento: por exemplo, suponha que o componente A tenha CA = 20 (20 outros componentes dependem dele), mas 14 deles usam apenas uma pequena parte de A. Quebrar A em componente A1 (contendo a parte menor e mais acoplada, CA = 14) e componente A2 (contendo a maior parte da funcionalidade) reduz o acoplamento aferente do bloco principal A2 de 20 para apenas 6!

Duas funções de aptidão automatizadas governam dependências (pp. 117–118): (1) Exemplo 5-8 calcula o total de dependências cruzadas (entrada + saída) por componente e alerta se ultrapassar um teto (ex.: >15, definido alto como grade de proteção contra acoplamento crescente); e (2) Exemplo 5-9 usa ArchUnit em Java para proibir chamadas cruzadas indesejadas específicas (noClasses().that().resideInAPackage('..ss.ticket.maintenance..').should().accessClassesThat().resideInAPackage('..ss.expert.profile..')). Na Saga Sysops Squad (segunda-feira, 15 de novembro, 09:45), Addison gera o anel de dependências dos 20 componentes com um plugin de IDE (Figura 5-16) e inicialmente desanima com tantas linhas — até perceber que seis delas vêm de Ticket shared (para Ticket completion, route, assign) e Reporting shared (para Ticket, Expert, Financial reports), que são bibliotecas compartilhadas de compilação (interfaces, helpers, entidades) e não serviços de runtime. Filtrar esses dois nós de biblioteca compartilhada gera a Figura 5-17: apenas 6 dependências limpas de runtime entre 18 componentes principais (4 para Notification vindas de Billing payment, Survey, Ticket completion e Ticket assign, mais Ticket route <-> Ticket assign e Expert profile <-> Ticket assign) — confirmando que a Sysops Squad é uma candidata forte e viável à refatoração!

### Princípio: Mapeie Acoplamento Entre Componentes e Filtre Bibliotecas Compartilhadas de Compilação Antes de Julgar Viabilidade
- **Regra:** Avalie a viabilidade da migração estritamente nas dependências de runtime entre componentes — ignorando nós internos dentro do componente e filtrando componentes de bibliotecas compartilhadas de compilação.
- **Por que vale:** Nós internos de um componente se movem intactos junto com ele, e bibliotecas de compilação continuam empacotadas como bibliotecas; apenas dependências de runtime entre componentes viram chamadas distribuídas dolorosas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Formula as 3 perguntas executivas da migração (viabilidade, esforço aproximado, refatoração vs. reescrita) e mostra detecção de dependência entre componentes no Exemplo 5-7 (pp. 111–113).
- Apresenta o radar visual em anel e a metáfora de dimensionamento para CIOs (bola de golfe Fig. 5-13, bola de basquete Fig. 5-14, avião comercial — Embraer 190 vs. Boeing 787 Dreamliner — Fig. 5-15, pp. 113–116).
- Demonstra como dividir um componente muito acoplado A (CA=20) em A1 (subconjunto menor acoplado, CA=14) e A2 (maioria da funcionalidade, CA=6) reduz o acoplamento aferente em A2 antes da migração (p. 116, PDF p. 134).
- Fornece Exemplo 5-8 (teto de >15 dependências totais, p. 117) e Exemplo 5-9 (regra ArchUnit bloqueando ss.ticket.maintenance -> ss.expert.profile, p. 118).
- Percorre a Saga Sysops Squad (15 nov, 09:45): anel completo de 20 componentes (Figura 5-16, p. 119) vs. anel filtrado de 18 componentes sem Ticket shared e Reporting shared (Figura 5-17, p. 120).

**Inferência:**
- Usar matrizes de dependência na IDE (IntelliJ DSM, JDepend, NDepend, Sonargraph, Structure101) leva minutos e pode economizar meses de sprints perdidas quando uma base se revela um 'avião comercial' (Figura 5-15).

*O blueprint abaixo reproduz fielmente a estrutura dos Exemplos 5-7, 5-8 e 5-9 das pp. 112, 117 e 118.*

### Exemplo Prático (Criado): Detecção e Governança de Acoplamento Entre Componentes (Exemplos 5-7, 5-8 e 5-9)
- **Cenário:** Identificar chamadas entre namespaces, limitar dependências totais por componente em 15 e bloquear acessos proibidos entre componentes no CI usando ArchUnit.
- **Implementação:** Combine inspeção de dependências (Ex. 5-7), função de aptidão de teto total de dependências (Ex. 5-8) e teste arquitetural ArchUnit (Ex. 5-9).

```text
// Example 5-7: Cross-component dependency (Survey -> Notification, p. 112)
namespace ss.survey
class CustomerSurvey {
  function createSurvey { ... }
  function sendSurvey {
    ss.notification.CustomerNotification.send(customer_id, survey) // Ce for Survey, Ca for Notification
  }
}

# Example 5-8: Limit total incoming + outgoing dependencies per component (p. 117)
FOREACH component, component_source_file_list IN component_source_file_map {
  FOREACH source_file IN component_source_file_list {
    incoming_count = used_by_other_components(source_file, component_source_file_map)
    outgoing_count = uses_other_components(source_file)
    total_count    = incoming_count + outgoing_count
  }
  IF total_count > 15 { send_alert(component, total_count) }
}

// Example 5-9: ArchUnit rule restricting component dependencies (p. 118)
public void ticket_maintenance_cannot_access_expert_profile() {
  noClasses().that()
    .resideInAPackage("..ss.ticket.maintenance..")
    .should().accessClassesThat()
    .resideInAPackage("..ss.expert.profile..")
    .check(myClasses);
}
```

- **Resultado:** Previne regressão de acoplamento durante a migração e entrega à liderança um veredito visual indiscutível de viabilidade (Fig. 5-17).

### Como Aplicar
1. Gere um grafo de dependências entre componentes nos nós-folha achatados do Passo 3 usando plugin de IDE ou analisador estático.
2. Separe componentes de biblioteca compartilhada de compilação (entidades, interfaces, helpers) dos componentes de domínio em runtime e inspecione ambas as visões (Figuras 5-16 e 5-17).
3. Classifique o grafo filtrado como Bola de Golfe (refatorar), Bola de Basquete (refatoração seletiva + reescrita) ou Avião Comercial (manter monólito ou reescrever tudo) e reporte as 3 respostas aos stakeholders.
4. Adicione guardrails automatizados: um teto total de dependências (Exemplo 5-8) e regras explícitas de proibição via ArchUnit/NetArchTest (Exemplo 5-9).
- **Onde usar:** Como Passo 4 logo após achatar os componentes — servindo como gate formal de Go/No-Go de viabilidade antes de investir em reestruturação de domínios e extração de serviços.
- **Quando NÃO usar:** Não execute antes do Passo 3 (Flatten Components), porque namespaces raiz não achatados distorcem as contagens aferentes e eferentes.
- **Verificação:** Tanto o anel bruto (com libs compartilhadas) quanto o filtrado (runtime principal) revisados. · Todas as 3 perguntas de viabilidade respondidas explicitamente e respaldadas pelo diagrama visual. · Regras ArchUnit e teto de dependências no CI passando no pipeline de build.

### Trade-Offs e Erros Comuns
- **Ganhos vs. Custos e Critério de Decisão** GANHOS: Fornece um radar rápido e objetivo de Go/No-Go antes que times gastem meses tentando refatorar um 'avião comercial' impossível.; Separar bibliotecas compartilhadas de compilação das chamadas de runtime evita pânico falso por referências benignas a helpers.; Regras ArchUnit travam fronteiras limpas para que times de produto não voltem a emaranhar componentes no meio da migração.. CUSTOS: Análise estática detecta dependências de código em tempo de compilação, NÃO acoplamento oculto em tabelas de banco em runtime (que exige a análise de dados do Capítulo 6) nem reflexão/despacho dinâmico.; Configurar o teto de dependências baixo demais (Exemplo 5-8) gera ruído de alertas em hubs legitimamente compartilhados como Notification.. CRITÉRIO DE DECISÃO: Avance para o Passo 5 quando o anel filtrado de runtime mostrar clusters limpos (Bola de Golfe ou Bola de Basquete seletiva); pare e reconsidere reescrita ou monólito quando o anel formar uma teia de Avião Comercial.
- [Erro comum] Pular direto para extração de microsserviços sem nunca plotar uma matriz de dependências de componentes.
- [Erro comum] Deixar um componente de alto CA monolítico quando uma pequena parcela causa a maior parte do fan-in (ex.: deixar de dividir CA=20 em A1=14 e bloco principal A2=6 antes da extração, p. 116).
- [Erro comum] Abandonar um candidato limpo à refatoração porque bibliotecas compartilhadas de compilação fizeram o diagrama sem filtro parecer denso.

### Links
- [connects] **arch-hard-parts/ch02-discerning-coupling**: Mapeia dependências estáticas de código aqui antes de o Capítulo 6 tratar acoplamento de banco e os Capítulos 9–11 tratarem acoplamento dinâmico/operacional.
- [applies] **legacy-code/ch09-cant-get-class-into-test-harness**: Quando um diagrama 'Bola de Basquete' revela clusters muito acoplados, as técnicas de costura e quebra de dependências de Feathers ajudam a desemaranhar fronteiras com segurança.

- **Termos de busca:** determine component dependencies golf ball basketball airliner Embraer 190 Boeing 787 ArchUnit Example 5-7 Example 5-8 Example 5-9 shared libraries filter dependency matrix

---

## §5.5 · Padrão Create Component Domains (Alinhamento de Namespaces, Travas de Domínio ArchUnit e os 5 Domínios da Sysops Squad) (pp. 120–126)

> **Ideia simples:** Como um serviço de granularidade grossa geralmente contém vários componentes (relação 1-para-muitos), agrupe componentes-folha logicamente relacionados sob nós explícitos de Domínio no namespace ainda DENTRO do monólito (ex.: ss.<domínio>.<subdomínio>.<componente>, Figura 5-18), alinhe com product owners e trave os domínios permitidos via ArchUnit (Exemplo 5-10) antes de retirar um único serviço.

Em arquiteturas distribuídas reais — especialmente Arquitetura Baseada em Serviços — a relação entre serviço e componentes é tipicamente um-para-muitos, não um-para-um. O Passo 5 (Create Component Domains) agrupa logicamente componentes relacionados em domínios de granularidade grossa dentro do monólito alinhando seu segundo nó de namespace (Figura 5-18: ss [Aplicação] . customer [Domínio] . billing [Subdomínio] . payment [Componente] . MonthlyBilling [Classe]). Por exemplo, as Tabelas 5-13 e 5-14 mostram a refatoração de ss.billing.payment, ss.billing.history e ss.supportcontract sob ss.customer.* (criando um subdomínio Billing ss.customer.billing.* ao lado de ss.customer.profile e ss.customer.supportcontract).

Uma vez alinhados os namespaces aos domínios, o Exemplo 5-10 os governa automaticamente em CI/CD pela regra ArchUnit restrict_domains(): classes().should().resideInAPackage('..ss.ticket..').orShould().resideInAPackage('..ss.customer..').orShould().resideInAPackage('..ss.admin..').check(myClasses). Qualquer desenvolvedor que acidentalmente adicionar um pacote raiz fora dos domínios aprovados falha o build imediatamente!

Na Saga Sysops Squad (quinta-feira, 18 de novembro, 13:15), Addison e Austen colaboram com o product owner Parker para definir cinco domínios alinhados ao negócio cobrindo todos os 20 componentes (Figura 5-19): (1) Domínio Ticket (ss.ticket, 8 componentes, Tabela 5-15) — absorvendo KB Maint (ss.ticket.kb.maintenance), KB Search (ss.ticket.kb.search) e Survey (ss.ticket.survey) junto aos cinco componentes ss.ticket.* existentes; (2) Domínio Customer (ss.customer, 4 componentes, Tabela 5-16) — movendo Billing Payment e History para ss.customer.billing.* e Support Contract para ss.customer.supportcontract ao lado de ss.customer.profile; (3) Domínio Reporting (ss.reporting, 4 componentes, Tabela 5-17) — já 100% alinhado desde o Passo 1, exigindo zero alterações; (4) Domínio Admin (ss.admin, 2 componentes, Tabela 5-18) — movendo Expert Profile (renomeado de ss.expert.profile para ss.admin.experts para evitar um subdomínio Expert desnecessário) e User Maintenance (ss.users -> ss.admin.users); e (5) Domínio Shared (ss.shared, 2 componentes, Tabela 5-18) — movendo Login (ss.login -> ss.shared.login; note que a Tabela 5-18 do livro impresso tem um pequeno erro tipográfico 'aa.shared.login') e Notification (ss.notification -> ss.shared.notification). Cada refatoração de domínio é executada de forma limpa via sua própria História de Arquitetura dentro do monólito.

### Princípio: Alinhe Domínios de Componentes Dentro do Monólito Com Donos do Negócio Antes de Extrair Serviços
- **Regra:** Codifique os domínios de negócio acordados na hierarquia de namespaces (app.domínio.[subdomínio].componente) e imponha-os via ArchUnit em todo o monólito antes de mover qualquer domínio para fora do processo.
- **Por que vale:** Mover um componente como Survey entre domínios dentro de um monólito é uma renomeação barata na IDE; movê-lo entre serviços implantados separadamente após a extração exige migrações distribuídas de contratos, deploys e dados.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Explica a relação 1-para-muitos entre serviços e componentes e a anatomia de namespace em 5 níveis Aplicação.Domínio.Subdomínio.Componente.Classe (Figura 5-18, p. 121).
- Demonstra a refatoração de namespaces do domínio Customer (Tabelas 5-13 e 5-14, pp. 121–122) e fornece o código de governança ArchUnit restrict_domains() (Exemplo 5-10, p. 123).
- Percorre a Saga Sysops Squad (18 nov, 13:15) com o product owner Parker definindo os 5 domínios (Figura 5-19, p. 124) e refatorações exatas de namespace nas Tabelas 5-15 (Ticket, 8 comps), 5-16 (Customer, 4 comps), 5-17 (Reporting, 4 comps, sem alteração) e 5-18 (Admin e Shared, 4 comps; destacando Expert Profile -> ss.admin.experts para evitar subdomínio desnecessário, pp. 125–126).

**Inferência:**
- Note duas sutis erratas editoriais no texto impresso da 1ª edição nas pp. 125–126: o texto da p. 125 menciona rapidamente 'billing and survey' sob Customer logo acima da Tabela 5-16 (que na verdade lista Billing e Support Contract — Survey pertence a Ticket na Tabela 5-15!), e a Tabela 5-18 imprime 'aa.shared.login' em vez de 'ss.shared.login'. Registrar ambas com transparência evita confusão ao conferir o livro impresso.

*O blueprint abaixo reproduz o Exemplo 5-10 (p. 123) e resume o mapeamento dos 5 domínios da Sysops Squad cobrindo todos os 20 componentes das Tabelas 5-15 a 5-18.*

### Exemplo Prático (Criado): Imposição de Domínios com ArchUnit (Exemplo 5-10) e Mapa de Namespaces dos Cinco Domínios
- **Cenário:** Travar no CI os cinco domínios aprovados pelo PO da Sysops Squad para que nenhum namespace desgarrado surja fora de ss.ticket, ss.customer, ss.reporting, ss.admin ou ss.shared.
- **Implementação:** Aplique a lista branca de pacotes do Exemplo 5-10 no ArchUnit junto às mudanças exatas de namespace das Tabelas 5-15 a 5-18.

```text
// Example 5-10: ArchUnit code for governing domains within an application (p. 123)
public void restrict_domains() {
  classes()
    .should().resideInAPackage("..ss.ticket..")
    .orShould().resideInAPackage("..ss.customer..")
    .orShould().resideInAPackage("..ss.admin..")
    // Extend in Sysops Squad with .orShould().resideInAPackage("..ss.reporting..")
    // and .orShould().resideInAPackage("..ss.shared..")
    .check(myClasses);
}

# Sysops Squad 5-Domain Alignment (20 components total, Tables 5-15..5-18):
#   ss.ticket.*    (8): kb.maintenance, kb.search, shared, maintenance, completion, assign, route, survey
#   ss.customer.*  (4): billing.payment, billing.history, profile, supportcontract
#   ss.reporting.* (4): shared, tickets, experts, financial
#   ss.admin.*     (2): experts (from ss.expert.profile), users (from ss.users)
#   ss.shared.*    (2): login (ss.shared.login), notification (ss.shared.notification)
```

- **Resultado:** Cada classe do monólito agora reside em um de cinco domínios de negócio bem governados, tornando a extração de serviços do Passo 6 limpa e mecânica.

### Como Aplicar
1. Sente com product owners e especialistas de domínio (não apenas arquitetos) para agrupar todos os componentes achatados em domínios de negócio coesos.
2. Desenhe o mapa de domínios com bordas sobre o monólito (Figura 5-19) e confirme que cada componente pertence a exatamente um domínio.
3. Crie uma História de Arquitetura por domínio para refatorar namespaces em <app>.<domínio>.[<subdomínio>].<componente>, cortando subdomínios desnecessários de filho único (como ss.expert.profile -> ss.admin.experts).
4. Adicione governança restrict_domains() com ArchUnit / NetArchTest (Exemplo 5-10) no CI para proibir pacotes de topo não aprovados.
- **Onde usar:** Como Passo 5 sempre que o radar de dependências do Passo 4 confirmar viabilidade — e mesmo se você decidir manter um monólito modular em vez de extrair serviços distribuídos!
- **Quando NÃO usar:** Não invente domínios apenas por camadas técnicas (ss.controllers, ss.services, ss.daos) — domínios precisam refletir capacidades de negócio (particionamento por domínio, FSA2 Cap. 2).
- **Verificação:** 100% dos componentes mapeados nos domínios acordados sem retardatários. · Product owner validou posicionamentos transversais (ex.: KB e Survey dentro de Ticket). · Teste ArchUnit do Exemplo 5-10 passando no CI cobrindo cada domínio aprovado.

### Trade-Offs e Erros Comuns
- **Ganhos vs. Custos e Critério de Decisão** GANHOS: Cria imediatamente um monólito modular limpo — gerando agilidade e clareza mesmo antes de pagar qualquer imposto de sistemas distribuídos.; Alinha a estrutura do código à propriedade de negócio (Lei de Conway / Manobra Inversa de Conway).; Torna as fronteiras de domínio exigíveis por testes automatizados de CI.. CUSTOS: Refatoração de namespaces toca imports por toda a base e exige coordenação para evitar conflitos de merge durante entregas ativas.; Domínios compartilhados (como ss.shared para Login e Notification) ainda concentram dependências transversais.. CRITÉRIO DE DECISÃO: Conclua o alinhamento de domínios em TODOS os domínios dentro do monólito antes de extrair o primeiro serviço — nunca misture alinhamento parcial com extração prematura.
- [Erro comum] Definir domínios em uma torre de marfim arquitetural sem envolver o product owner (perdendo coesão de negócio como KB/Survey dentro de Ticket).
- [Erro comum] Manter subdomínios redundantes de um único componente (ex.: ss.admin.expert.profile em vez de ss.admin.experts).
- [Erro comum] Pular a imposição de domínios via ArchUnit, permitindo que desenvolvedores criem novos pacotes de topo ad-hoc uma semana depois.

### Links
- [applies] **fundamentos-arq/ch02-architectural-thinking**: Implementa o particionamento por domínio sobre o particionamento técnico do FSA2 diretamente na estrutura de pacotes do monólito.
- [applies] **fundamentos-arq/ch13-service-based-architecture**: Cada domínio de componentes criado aqui mapeia 1:1 para um serviço de domínio de granularidade grossa no estilo de Arquitetura Baseada em Serviços do FSA2.

- **Termos de busca:** create component domains namespace nodes ArchUnit restrict_domains Example 5-10 Parker ss.ticket ss.customer ss.reporting ss.admin ss.shared

---

## §5.6 · Padrão Create Domain Services (Arquitetura Baseada em Serviços, Regra de Sequenciamento e Resumo) (pp. 126–130)

> **Ideia simples:** Somente APÓS todos os domínios de componentes estarem alinhados dentro do monólito, extraia cada domínio um a um para um Serviço de Domínio de granularidade grossa implantado separadamente e acessado remotamente pela UI sobre o banco compartilhado existente (Arquitetura Baseada em Serviços, Figuras 5-20..5-22) — e governe cada serviço extraído com uma trava ArchUnit de domínio único (Exemplo 5-11).

O Passo 6 (Create Domain Services) realiza o salto físico do monólito modular para uma Arquitetura Baseada em Serviços (SBA, Figura 5-20) distribuída: serviços de domínio de granularidade grossa implantados separadamente (cada um abrigando vários componentes relacionados), acessados remotamente pela UI enquanto inicialmente continuam compartilhando o banco de dados monolítico existente. Extrair um domínio (ex.: retirar Reporting para um Reporting Domain Service externo, Figura 5-21) exige criar um novo projeto/repositório, mover o código do domínio alinhado, expor protocolos de acesso remoto (REST/mensageria) para a UI e configurar pipelines independentes de deploy.

Os autores destacam um alerta crítico de sequenciamento (p. 128): NUNCA comece a extrair serviços de domínio até que o Passo 5 (Create Component Domains) esteja concluído em TODO o monólito! Suponha que você extraísse Ticket em um serviço implantado cedo demais — e só depois descobrisse, ao alinhar o restante, que Survey pertence ao domínio Ticket. Mover Survey após a extração exige refatorar múltiplos repositórios, contratos remotos e deploys em vez de uma simples movimentação de pacote no monólito. Assim que um serviço de domínio É extraído, o Exemplo 5-11 impõe pureza de domínio dentro do seu workspace via ArchUnit: classes().should().resideInAPackage('..ss.ticket..').check(myClasses) — impedindo que código de outros domínios se infiltre no serviço de Ticket.

Na Saga Sysops Squad (terça-feira, 23 de novembro, 09:04), Addison e Austen trabalham com o time de desenvolvimento para migrar um domínio por vez a partir da Figura 5-19, chegando a uma Arquitetura Baseada em Serviços limpa de cinco serviços (Figura 5-22): Customer Domain Service (4 componentes), Admin Domain Service (2 componentes), Shared Domain Service (2 componentes), Ticket Domain Service (8 componentes) e Reporting Domain Service (4 componentes). Como conclui o Resumo do Capítulo 5 (p. 130), aplicar esses seis padrões entrega uma arquitetura distribuída real — muitas vezes suficiente como destino final — ou serve como degrau sólido para microsserviços mais finos quando a decomposição de dados operacionais (Capítulo 6) e os trade-offs de granularidade (Capítulo 7) forem enfrentados.

### Princípio: Conclua Todo o Alinhamento de Domínios Antes de Extrair o Primeiro Serviço e Trave Cada Serviço a Um Domínio
- **Regra:** Extraia domínios incrementalmente em serviços de domínio SBA implantados separadamente apenas após cada domínio do monólito estar alinhado, e proteja cada repositório de serviço com um teste ArchUnit de domínio único.
- **Por que vale:** Adiar a extração até o alinhamento completo elimina realocações caras entre repositórios, enquanto a SBA entrega agilidade distribuída imediatamente sem forçar divisão prematura do banco.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Define a topologia básica da Arquitetura Baseada em Serviços: UI acessando remotamente serviços de domínio de granularidade grossa sobre um banco compartilhado (Figura 5-20, p. 127).
- Ilustra a extração incremental de Reporting (Figura 5-21, p. 128) e alerta explicitamente contra extrair qualquer serviço antes de todos os domínios estarem alinhados usando o cenário de realocação de Ticket/Survey (p. 128).
- Fornece a regra ArchUnit de domínio único por workspace restrict_domain_within_ticket_service() (Exemplo 5-11, p. 129).
- Conclui a Saga Sysops Squad (23 nov, 09:04) com todos os cinco serviços de domínio implantados separadamente (Figura 5-22, p. 130) e encerra o Capítulo 5 fazendo a ponte para decomposição de dados (Cap. 6) e granularidade (Cap. 7) (Resumo, p. 130).

**Inferência:**
- Note que após o Passo 6, a Sysops Squad ainda compartilha um único banco de dados monolítico (logo todos os 5 serviços ainda pertencem a um único quantum arquitetural segundo o Capítulo 2!) — exatamente por isso o Capítulo 6 ataca imediatamente a separação dos dados operacionais.

*O blueprint abaixo reproduz o Exemplo 5-11 (p. 129) junto aos 5 serviços de domínio extraídos da Sysops Squad na Figura 5-22 (p. 130).*

### Exemplo Prático (Criado): Governança de Serviço de Domínio Único (Exemplo 5-11) e Topologia Final SBA da Sysops Squad
- **Cenário:** Extrair os cinco domínios alinhados da Sysops Squad em cinco serviços implantados separadamente e impor pureza de domínio único em cada workspace de serviço.
- **Implementação:** Mova um domínio por vez para seu próprio projeto de deploy, converta chamadas em processo da UI em chamadas remotas e adicione o Exemplo 5-11 ao pipeline de CI de cada serviço.

```text
// Example 5-11: ArchUnit code for governing components within the Ticket domain service (p. 129)
public void restrict_domain_within_ticket_service() {
  classes()
    .should().resideInAPackage("..ss.ticket..")
    .check(myClasses);
}

# Final Sysops Squad Service-Based Architecture (Figure 5-22, p. 130):
#   UI (Remote Access)
#     ├── Customer Domain Service   (Profile, Support contracts, Billing payments, Billing history)
#     ├── Admin Domain Service      (Expert profile, User maintenance)
#     ├── Shared Domain Service     (Login, Notification)
#     ├── Ticket Domain Service     (Maint, Shared, Completion, Assign, Route, Survey, KB maint, KB search)
#     └── Reporting Domain Service  (Reporting shared, Financial, Ticket, Expert reports)
#   All 5 services still share the monolithic DB until Chapter 6 decomposes operational data.
```

- **Resultado:** Conquista deploy independente, escopos de teste focados e isolamento de falhas por domínio em cinco serviços limpos sem a complexidade inicial de microsserviços.

### Como Aplicar
1. Confirme que o Passo 5 está 100% concluído em todos os domínios do monólito (zero movimentações pendentes entre domínios).
2. Escolha primeiro o domínio mais limpo e de maior valor (ex.: Reporting na Figura 5-21) para validar integração remota da UI, pipelines CI/CD e observabilidade.
3. Crie um novo projeto/repositório, mova o pacote alinhado do domínio para fora do monólito e exponha uma interface remota de granularidade grossa para a UI.
4. Adicione um teste ArchUnit de domínio único (Exemplo 5-11) na suíte do serviço extraído para impedir infiltração de código de outros domínios.
5. Repita domínio por domínio até alcançar a Arquitetura Baseada em Serviços alvo (Figura 5-22) — depois avalie se SBA já atende suas características arquiteturais ou se decomposição de banco (Cap. 6) e granularidade mais fina (Cap. 7) se justificam.
- **Onde usar:** Como Passo 6 quando todos os cinco padrões pré-requisitos estiverem completos e os direcionadores arquiteturais (agilidade de deploy, tolerância a falhas, escala independente) justificarem latência remota e custo operacional.
- **Quando NÃO usar:** Pare no Passo 5 (monólito modular) se o time não tiver maturidade DevOps distribuída ou se a agilidade de deploy já for atendida por um único artefato bem particionado.
- **Verificação:** Cada serviço de domínio extraído faz deploy de forma independente e passa em seu teste ArchUnit de domínio único (Exemplo 5-11). · A UI comunica-se com os serviços extraídos exclusivamente por interfaces remotas explícitas (zero imports em processo remanescentes). · Todos os 20 componentes da Sysops Squad contabilizados nos 5 serviços de domínio (Figura 5-22).

### Trade-Offs e Erros Comuns
- **Ganhos vs. Custos e Critério de Decisão** GANHOS: Ganhos imediatos em frequência de deploy, testabilidade, manutenibilidade e isolamento de falhas por domínio.; Adiar a decomposição do banco mantém transações ACID intactas enquanto os times se adaptam à operação distribuída.; Oferece um ponto de parada seguro e de baixo risco (SBA) que pode até eliminar a necessidade de microsserviços completos.. CUSTOS: Introduz latência de rede, modos de falha remotos, versionamento e sobrecarga de monitoramento distribuído entre UI e serviços de domínio.; O banco monolítico compartilhado continua sendo um único quantum arquitetural (Cap. 2) e potencial gargalo de evolução de schema até o Capítulo 6.; Extrair prematuramente antes de concluir o Passo 5 gera refatorações dolorosas entre serviços.. CRITÉRIO DE DECISÃO: Adote a Arquitetura Baseada em Serviços como seu primeiro marco distribuído; avance para Microsserviços SOMENTE se o acoplamento do banco compartilhado (Cap. 6) ou demandas de escala/agilidade intradomínio (Cap. 7) provarem que SBA não basta.
- [Erro comum] Extrair o primeiro serviço de domínio enquanto outros domínios ainda não estão alinhados (forçando realocações entre repositórios como Survey -> Ticket depois).
- [Erro comum] Replicar espaguete monolítico dentro de cada serviço extraído ao pular a checagem de pacote único do Exemplo 5-11.
- [Erro comum] Assumir que SBA é 'incompleta' e correr direto para 50 microsserviços minúsculos quando 5 serviços de domínio já atendem todos os SLAs.

### Links
- [connects] **arch-hard-parts/ch02-discerning-coupling**: Explica por que todos os 5 serviços SBA ainda formam 1 quantum arquitetural até que seu banco compartilhado seja decomposto no Capítulo 6.
- [connects] **arch-hard-parts/ch04-architectural-decomposition**: Entrega a estratégia de degrau via Arquitetura Baseada em Serviços que o Capítulo 4 recomendou frente a saltos big-bang para microsserviços.
- [applies] **fundamentos-arq/ch13-service-based-architecture**: Realiza diretamente a topologia de Arquitetura Baseada em Serviços do FSA2 (serviços de domínio grossos + banco compartilhado) por uma receita repetível de refatoração.

- **Termos de busca:** create domain services service-based architecture SBA ArchUnit restrict_domain_within_ticket_service Example 5-11 Figure 5-20 Figure 5-22 incremental extraction Sysops Squad 5 services

---

## Todas as 22 Figuras Inspecionadas (Redesenhos Originais)

### Figure 5-1 (p. 83, PDF 101) — Fluxo e Uso dos Padrões de Decomposição Baseada em Componentes
- **O que mostra:** Os seis padrões sequenciais de refatoração que conectam uma Aplicação Monolítica à Arquitetura Baseada em Serviços (Passo 6) e, opcionalmente, a Microsserviços.
- **Como ler:** Siga o caminho tracejado em serpentina: Monólito -> 1. Identify & Size -> 2. Gather Common Domain Components -> 3. Flatten Components -> 4. Determine Component Dependencies -> 5. Create Component Domains -> 6. Create Domain Services (SBA) -> Microsserviços opcional.
- **Insight:** Cada padrão resolve pré-requisitos estruturais para o próximo; pular direto do monólito para extração de serviços cria lama distribuída.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-1.svg

```text
[Monolithic App] -> (1) Identify & Size -> (2) Gather Common -> (3) Flatten
                                                                   |
[Microservices]  <- (6) Domain Services <- (5) Component Domains <- (4) Dependencies
```

### Figure 5-2 (p. 91, PDF 109) — O Componente Reporting É Grande Demais (33% da Base de Código)
- **O que mostra:** Os 18 componentes iniciais da Sysops Squad dentro do monólito com Reporting destacado em vermelho como anomalia extrema (33%, 27.765 instruções, 162 arquivos).
- **Como ler:** Compare o bloco vermelho desproporcional de Reporting com os 17 componentes vizinhos que variam entre 2% e 9% das instruções totais.
- **Insight:** Distorção de tamanho (>10% ou >3 desvios padrão da média) revela módulos com múltiplas responsabilidades ocultas que precisam ser decompostos antes do alinhamento de domínio.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-2.svg

```text
[UI] / Login, Billing*, Customer/Expert Profile, KB*, Ticket*, Survey*, Support, Users
[REPORTING: 33% · 27,765 stmts · 162 files  <-- OUTLIER!]
```

### Figure 5-3 (p. 92, PDF 110) — Reporting Dividido em Quatro Componentes Equilibrados
- **O que mostra:** O monólito Sysops Squad refatorado após dividir ss.reporting em quatro componentes equilibrados (Reporting shared 7%, Financial 9%, Ticket reports 8%, Expert reports 9%).
- **Como ler:** Observe o quadrante inferior direito em azul-petróleo: ss.reporting deixa de ser um componente e passa a ser um subdomínio contendo quatro componentes-folha equilibrados.
- **Insight:** Dividir um componente de 33% em quatro de 7%–9% elimina a distorção e coloca todos os 21 componentes da Sysops Squad abaixo do limite de 10%.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-3.svg

```text
ss.reporting (subdomain) -> [Reporting shared 7%] [Financial 9%] [Ticket reports 8%] [Expert reports 9%]
```

### Figure 5-4 (p. 98, PDF 116) — Funcionalidade de Notificação Duplicada em Três Componentes
- **O que mostra:** Destaca Customer notification, Ticket notify e Survey notify em três áreas diferentes do monólito executando lógica duplicada de notificação ao cliente.
- **Como ler:** Identifique os três blocos destacados em ciano espalhados no topo, dentro de Ticket e dentro de Survey.
- **Insight:** Comportamento comum de domínio (notificar um cliente) escondido sob nomes/namespaces diferentes causa manutenção duplicada e serviços fragmentados no futuro.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-4.svg

```text
[Customer notification] + [Ticket -> Ticket notify] + [Survey -> Survey notify]  ==> 3x duplicated logic
```

### Figure 5-5 (p. 100, PDF 118) — Notificação Consolidada em um Único Componente
- **O que mostra:** Monólito pós-consolidação mostrando o componente único Notification (ss.notification) substituindo Customer notification, Ticket notify e Survey notify.
- **Como ler:** Note que Ticket notify e Survey notify desapareceram de Ticket e Survey, restando um componente Notification consolidado com acoplamento aferente agregado CA = 5 inalterado.
- **Insight:** Sempre cheque o acoplamento aferente (CA) antes de consolidar: aqui CA foi de 2+2+1 para 5 no total — acoplamento aceitável em troca de eliminar triplicação.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-5.svg

```text
[Notification (ss.notification, CA=5)] <-- Billing payment, Support contract, Ticket, Ticket route, Survey
```

### Figure 5-6 (p. 103, PDF 121) — Componentes, Namespaces Raiz e Classes Órfãs
- **O que mostra:** 'Colinas' de namespaces de baixo para cima ilustrando componentes em nós-folha (.templates, .login, .assign, .route) versus namespaces raiz estendidos (.survey, .ticket) contendo código órfão (C vermelho).
- **Como ler:** Leia da base ss para cima: selos C verdes estão em nós-folha válidos; selos C vermelhos dentro de .survey e .ticket marcam classes órfãs violando a regra do nó-folha.
- **Insight:** Um componente é estritamente o nó-folha de um namespace; qualquer arquivo-fonte em um namespace pai/raiz é uma classe órfã que gera ambiguidade nas fronteiras de serviço.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-6.svg

```text
  [C .templates]             [C .assign] [C .route]   <-- Leaf-node components
[RED-C .survey] [C .login] [RED-C .ticket]            <-- Root namespaces with orphaned classes
[==================== ss =========================]
```

### Figure 5-7 (p. 104, PDF 122) — Opção 1: Achatar Survey Para Baixo em .survey
- **O que mostra:** Colapso do namespace filho .templates para baixo em .survey para que ambos os conjuntos de classes vivam em um único componente nó-folha ss.survey.
- **Como ler:** Siga a seta âmbar mostrando as classes de template movidas para .survey, removendo a colina .templates e deixando .survey e .login como nós-folha limpos.
- **Insight:** Achate para baixo quando o subcomponente é pequeno, de baixa volatilidade e não tem motivo independente de deploy ou escala para existir separado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-7.svg

```text
[C C .survey]   [C .login]   <-- Both clean leaf-node components
[========== ss ==========]
```

### Figure 5-8 (p. 105, PDF 123) — Opção 2: Achatar Survey Para Cima em Novos Componentes Folha
- **O que mostra:** Elevação das classes órfãs de .survey para cima em novos componentes-folha (.create e .process) ao lado de .templates, transformando .survey em subdomínio puro sem código.
- **Como ler:** Note que a barra azul .survey agora tem zero selos C; todo código-fonte reside em nós-folha (.templates, .create, .process, .login).
- **Insight:** Achate para cima quando o código órfão é grande ou muda independentemente dos subcomponentes irmãos, preservando modularidade fina.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-8.svg

```text
[C .templates] [C .create] [C .process]               <-- Leaf nodes
[  .survey (clean subdomain, 0 code)  ] [C .login]
[======================= ss ======================]
```

### Figure 5-9 (p. 105, PDF 123) — Código Compartilhado em um Namespace Raiz Ainda É Órfão
- **O que mostra:** Alerta que deixar interfaces compartilhadas, classes abstratas ou utilitários no namespace raiz .survey sob .templates/.create/.process ainda viola a regra do nó-folha.
- **Como ler:** Observe o selo C vermelho em .survey: mesmo classes 'helper' ou 'shared' contam como classes órfãs se ficarem em um nó não-folha.
- **Insight:** Código compartilhado deixado em namespaces raiz vira acoplamento invisível na extração de serviços e nunca deve ser isentado do achatamento.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-9.svg

```text
[C .templates] [C .create] [C .process]
[RED-C .survey (shared code = STILL ORPHANED!)]
[===================== ss ====================]
```

### Figure 5-10 (p. 106, PDF 124) — Código Compartilhado de Survey Movido para seu Próprio Componente Folha
- **O que mostra:** Move o código compartilhado de ss.survey para um componente-folha dedicado ss.survey.shared (ou nome único .sharedcode / .commoncode para métricas automáticas).
- **Como ler:** Observe a caixa âmbar .shared no nível folha ao lado de .templates, .create e .process, deixando .survey totalmente livre de arquivos-fonte.
- **Insight:** Dar aos nós-folha de código compartilhado um sufixo único consistente (como .sharedcode) permite calcular automaticamente o percentual exato de código compartilhado no monólito.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-10.svg

```text
[C .shared] [C .templates] [C .create] [C .process]
[             .survey (clean subdomain)            ]
[======================== ss ======================]
```

### Figure 5-11 (p. 108, PDF 126) — Survey e Ticket Contêm Classes Órfãs e Precisam Ser Achatados
- **O que mostra:** Monólito Sysops Squad destacando Ticket (45 classes órfãs envolvendo Ticket route e Ticket assign) e Survey (5 classes órfãs envolvendo Survey templates).
- **Como ler:** Identifique as duas caixas ciano envolventes à esquerda — ambas contêm código diretamente nos namespaces pais enquanto também possuem subcomponentes aninhados.
- **Insight:** Visualizar caixas de componentes aninhadas expõe 'colinas' estruturais imediatamente antes de iniciar a análise de dependências.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-11.svg

```text
[Ticket (45 orphaned) -> [Ticket route] [Ticket assign]]
[Survey (5 orphaned)  -> [Survey templates]]
```

### Figure 5-12 (p. 110, PDF 128) — Sysops Squad Após Achatar os Componentes Ticket e Survey
- **O que mostra:** Monólito achatado com 20 componentes: Ticket elevado em 5 componentes-folha (shared, maintenance, completion, route, assign) e Survey colapsado para baixo em 1 componente-folha.
- **Como ler:** Verifique que nenhuma caixa está dentro de outra caixa de componente — cada componente do monólito inteiro agora é um nó-folha plano.
- **Insight:** Escolher achatamento para cima vs. para baixo depende do contexto: volatilidade e tamanho de Ticket justificaram 5 folhas, enquanto simplicidade de Survey justificou colapsar em 1.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-12.svg

```text
[Ticket shared] [Ticket maint] [Ticket completion] [Ticket route] [Ticket assign]
[Survey (flattened ss.survey)]   --> ZERO nested component hills (20 flat leaves)
```

### Figure 5-13 (p. 113, PDF 131) — Dependências Mínimas entre Componentes (Tamanho Bola de Golfe)
- **O que mostra:** Matriz circular de dependências de 18 componentes com apenas 1 linha de dependência entre componentes, acompanhada das três respostas de viabilidade (Sim / Bola de golfe / Refatoração).
- **Como ler:** Observe o interior quase vazio do anel à esquerda e o cartão verde à direita respondendo viabilidade, esforço e refatoração vs. reescrita.
- **Insight:** Diagramas esparsos de dependências confirmam baixo acoplamento entre componentes, tornando a refatoração direta para serviços distribuídos altamente viável.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-13.svg

```text
18 components in circle, 1 edge -> Feasible: YES | Effort: Golf ball | Strategy: Refactor
```

### Figure 5-14 (p. 114, PDF 132) — Altas Dependências entre Componentes (Tamanho Bola de Basquete)
- **O que mostra:** Matriz circular típica de monólitos corporativos reais: acoplamento intenso em âmbar concentrado de um lado enquanto componentes do lado direito ficam mais limpos (Talvez / Bola de basquete / Misto).
- **Como ler:** Contraste as cordas densas do lado esquerdo com os nós mais limpos no topo direito — componentes limpos podem ser refatorados enquanto núcleos emaranhados podem exigir reescrita pontual.
- **Insight:** Matrizes de dependência funcionam como radar mostrando exatamente onde se escondem os focos de acoplamento para decidir componente por componente entre refatorar e reescrever.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-14.svg

```text
18 components in circle, ~20 asymmetric edges -> Feasible: MAYBE | Effort: Basketball | Strategy: Mixed
```

### Figure 5-15 (p. 115, PDF 133) — Dependências Excessivas entre Componentes (Tamanho Avião Comercial)
- **O que mostra:** Matriz circular preenchida por uma teia vermelha densa conectando quase todos os componentes (Não / Avião comercial — Embraer 190 ou Boeing 787 / Reescrita total).
- **Como ler:** Observe a malha vermelha sólida cruzando o anel: tentar extrair qualquer componente arrasta quase o monólito inteiro junto.
- **Insight:** Quando o acoplamento forma uma teia todos-para-todos, tentar refatorar o código é desperdício garantido — reconheça cedo e opte por manter o monólito ou reescrever.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-15.svg

```text
18 components in circle, dense web -> Feasible: NO | Effort: Airliner (E190/787) | Strategy: Total rewrite
```

### Figure 5-16 (p. 119, PDF 137) — Dependências de Componentes na Aplicação Sysops Squad
- **O que mostra:** Todos os 20 componentes achatados da Sysops Squad em anel mostrando ligações de runtime em âmbar (centradas em Notification, Ticket assign, Survey) e ligações tracejadas azuis de compilação de Ticket shared e Reporting shared.
- **Como ler:** Diferencie os dois nós azuis de biblioteca compartilhada embaixo à esquerda (Ticket shared -> 3 folhas de ticket; Reporting shared -> 3 folhas de relatório) das 7 arestas âmbar de runtime.
- **Insight:** Diagramas brutos de dependência frequentemente assustam mais do que a realidade até separarmos bibliotecas compartilhadas de compilação do acoplamento de domínio em runtime.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-16.svg

```text
20 components: Notification hub (4 amber edges) + Ticket/Expert/Survey (3 amber) + Ticket/Reporting shared (6 blue compile-time)
```

### Figure 5-17 (p. 120, PDF 138) — Dependências da Sysops Squad Sem Componentes de Biblioteca Compartilhada
- **O que mostra:** O mesmo anel de dependências da Sysops Squad após filtrar Ticket shared e Reporting shared (18 componentes principais), revelando dependências de runtime limpas e mínimas.
- **Como ler:** Conte as cordas âmbar restantes: exatamente 6 ligações entre 18 componentes (4 em Notification vindas de Billing payment, Survey, Ticket completion e Ticket assign, mais Ticket route–Ticket assign e Expert profile–Ticket assign), sem acoplamento cruzado em Billing history, Customer profile, KB, Support contract, Reports, Login ou User maintenance.
- **Insight:** Filtrar bibliotecas compartilhadas de compilação dá aos arquitetos o sinal real: a Sysops Squad fica próxima à complexidade 'bola de golfe' e é excelente candidata à decomposição distribuída.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-17.svg

```text
18 core components, exactly 6 runtime edges (4->Notification, route-assign, expert-assign) -> Clean candidate for Service-Based Architecture!
```

### Figure 5-18 (p. 121, PDF 139) — Domínios de Componentes Identificados por Nós de Namespace
- **O que mostra:** Anatomia de um namespace hierárquico (ss.customer.billing.payment.MonthlyBilling) mapeando cada segmento para Aplicação, Domínio, Subdomínio, Componente e Classe.
- **Como ler:** Leia da esquerda para a direita: ss = Aplicação, customer = Domínio, billing = Subdomínio, payment = Componente (nó-folha), MonthlyBilling = Classe dentro do componente.
- **Insight:** Codificar domínios diretamente no segundo nó do namespace torna as fronteiras arquiteturais verificáveis por máquina via ArchUnit/NetArchTest antes de extrair um único serviço.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-18.svg

```text
ss          . customer . billing   . payment   . MonthlyBilling
Application   Domain     Subdomain   Component   Class
```

### Figure 5-19 (p. 124, PDF 142) — Os Cinco Domínios de Componentes Identificados na Sysops Squad
- **O que mostra:** Todos os 20 componentes da Sysops Squad agrupados logicamente dentro do monólito em cinco domínios com bordas acordados com o PO Parker: Customer, Admin, Shared, Ticket e Reporting.
- **Como ler:** Confira cada moldura colorida de domínio: Customer (4), Admin (2), Shared (2), Ticket (8, absorvendo KB e Survey) e Reporting (4) — ainda implantados dentro do monólito único.
- **Insight:** Alinhar domínios primeiro dentro do monólito (junto ao PO) resolve posicionamentos transversais (como KB e Survey em Ticket) de forma barata via refatorações de IDE.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-19.svg

```text
[UI] -> [Customer (4)] [Admin (2)] [Shared (2)] [Ticket (8: KB+Ticket+Survey)] [Reporting (4)]
```

### Figure 5-20 (p. 127, PDF 145) — A Topologia Básica de uma Arquitetura Baseada em Serviços
- **O que mostra:** Topologia canônica de Arquitetura Baseada em Serviços: uma única Interface de Usuário fazendo chamadas remotas para quatro Serviços de Domínio de granularidade grossa (cada um com vários componentes) sobre um Banco de Dados compartilhado.
- **Como ler:** Siga as setas de cima para baixo: UI -> 4 caixas de serviços de domínio implantados separadamente (cada uma contendo 4 componentes internos) -> cilindro do Banco de Dados compartilhado.
- **Insight:** A Arquitetura Baseada em Serviços entrega grande parte da agilidade, testabilidade e isolamento de falhas de sistemas distribuídos adiando a difícil decomposição de banco (Cap. 6) até ser necessária.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-20.svg

```text
[User Interface] --remote--> [Domain Svc 1..4 (multi-component)] --> [(Shared Database)]
```

### Figure 5-21 (p. 128, PDF 146) — Domínios de Componentes São Movidos para Serviços de Domínio Externos
- **O que mostra:** Passo incremental de extração mostrando o domínio alinhado Reporting retirado do monólito para um Reporting Domain Service externo chamado remotamente pela UI sobre o banco compartilhado.
- **Como ler:** Siga a seta tracejada verde da vaga de Reporting dentro do monólito para o Reporting Domain Service externo, mais a chamada remota azul da UI.
- **Insight:** Só comece a extrair serviços de domínio APÓS todos os domínios de componentes estarem refatorados no monólito — senão realocações tardias (como mover Survey para Ticket) viram refatorações distribuídas caras.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-21.svg

```text
[Monolith: UI + Customer/Admin/Shared/Ticket + (Reporting vacated)] --extract--> [Reporting Service] <--remote-- UI
```

### Figure 5-22 (p. 130, PDF 148) — Serviços de Domínio Implantados Separadamente para a Sysops Squad
- **O que mostra:** Estado alvo final do Capítulo 5: Interface de Usuário acessando remotamente todos os cinco serviços de domínio implantados separadamente da Sysops Squad (Customer, Admin, Shared, Ticket, Reporting) com seus componentes exatos.
- **Como ler:** Acompanhe o barramento vertical de acesso remoto da UI para cada um dos cinco serviços de domínio e confira todos os 20 componentes achatados listados à direita.
- **Insight:** Executando todos os seis padrões de decomposição baseada em componentes em ordem, o time transformou um monólito emaranhado de 18 componentes em uma Arquitetura Baseada em Serviços limpa de 5 serviços, pronta para decomposição de banco (Cap. 6) e granularidade (Cap. 7).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-22.svg

```text
[UI (Remote Access)] ==> Customer (4) | Admin (2) | Shared (2) | Ticket (8) | Reporting (4)  [20 components total]
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [CONFIRMS] Spring Modulith 2.2.0 (Nov 2026): Verificação Nativa de Módulos de Aplicação, Outbox Transacional de Eventos e Evolução de Schema por Módulo (2026-11-19)
- **Fonte primária:** https://github.com/spring-projects/spring-modulith/releases/tag/2.2.0 (Oliver Drotbohm & Spring Modulith Maintainers · Spring Modulith Official GitHub Release 2.2.0)
- **O que mudou:** O Spring Modulith 2.2.0 (nov 2026) operacionaliza a decomposição por componentes dos Capítulos 4–6 diretamente dentro do monólito antes da extração em rede: verifica fronteiras de pacotes de domínio automaticamente no build/startup, bloqueia vazamentos internos entre módulos, fornece Registro Transacional de Publicação de Eventos (padrão outbox) e suporta migrações de schema por módulo.
- **Relação com o Cap. 5:** Confirma os Capítulos 4–6: torna o estágio intermediário da Decomposição por Componentes (componentes achatados limpos + schemas lógicos isolados) verificável em código para adiar ou executar a extração com segurança.
- **Ação prática:** Após achatar namespaces com os seis padrões do Capítulo 5, trave as novas fronteiras de domínio com verificação modular nativa do framework (ex.: Spring Modulith na JVM) antes de decidir quais componentes realmente exigem extração em rede.
