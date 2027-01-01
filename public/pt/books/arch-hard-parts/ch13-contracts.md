# SAHP Capítulo 13: Contratos

- **Livro:** Arquitetura de Software: As Partes Difíceis (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edição:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Páginas:** pp. 365–380 (PDF 383–398)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts/ch13-contracts
- **Verificação:** 9/10 (2027-01-01) · Ledger 21/27 extracted

> **Resumo direto:** O Capítulo 13 apresenta Contratos como uma quarta dimensão ortogonal que corta o espaço 3D de mensageria distribuída, mapeando o espectro estrito-a-frouxo (XML/JSON Schema e gRPC passando por GraphQL/REST até JSON KVP), Contratos Orientados ao Consumidor (governança CI/CD em modelo pull), Acoplamento por Carimbo (tanto o antipadrão de superacoplamento/banda quanto seu uso deliberado em workflows coreografados) e a topologia de contratos da Sysops Squad com o ADR-13.

## §13.1 · Contratos Estritos Versus Frouxos, Contratos em Microsserviços e Contratos Orientados ao Consumidor (365–375)

> **Ideia simples:** Um contrato em arquitetura distribuída é o formato acordado pelo qual partes de um sistema trocam informações ou dependências, formando uma quarta dimensão ortogonal que corta o espaço 3D de comunicação, consistência e coordenação. Escolher uma tecnologia como gRPC antes de analisar o rigor do contrato coloca implementação à frente da arquitetura; arquitetos devem posicionar cada ponto de integração intencionalmente no espectro estrito-a-frouxo e combinar payloads frouxos com Contratos Orientados ao Consumidor (CDCs) quando precisarem de desacoplamento e segurança em tempo de compilação.

Na abertura do capítulo (sexta-feira, 15 de abril, 12:01), Sydney pergunta se a Sysops Squad deveria padronizar gRPC em todas as chamadas entre serviços. Addison corrige: gRPC é um detalhe de implementação, enquanto a decisão arquitetural é se cada integração exige um contrato estrito ou frouxo. Os autores definem contrato nas partes difíceis distribuídas como 'o formato usado pelas partes de uma arquitetura para transmitir informações ou dependências' (p. 366). Como os contratos atravessam ortogonalmente comunicação, consistência e coordenação (Figura 13-1), o arquiteto pode combinar transporte síncrono ou assíncrono com formatos estritos ou frouxos.

Os contratos formam um espectro contínuo do estrito ao frouxo (Figura 13-2, p. 367). No extremo estrito ficam XML Schema (XSD), JSON Schema, objetos serializados (ex.: RMI) e RPC (incluindo gRPC). Contratos estritos impõem nomes exatos, tipos, restrições e obrigatoriedade: o Exemplo 13-1 (p. 368) define um JSON Schema exigindo `acct`, `cusip` e `shares` (inteiro com `minimum: 100`) em `required`. No meio ficam GraphQL e REST (cuja rigidez depende do payload). REST modela recursos em vez de procedimentos RPC, tornando contratos menos frágeis: consultar um recurso de avião por `seats` (assentos) não quebra se detalhes de `engine` (motores) forem adicionados depois (p. 368). O GraphQL permite ao consumidor declarar apenas o subconjunto necessário — o Exemplo 13-2 mostra Wishlist pedindo apenas `name: String` do Profile completo no Exemplo 13-3 (`name`, `addr1`, `addr2`, `addr3`, `country`, `state`, `zip`, `email`, `phone`). Incluir todos os campos de Profile 'por precaução' ('just in case') é um antipadrão de stamp coupling; manter contratos no nível estritamente necessário ('need to know') evita fragilidade desnecessária (p. 369). No extremo frouxo ficam contratos orientados a valores, JSON simples e mapas/arrays de pares chave-valor (KVP) — ilustrados no Exemplo 13-4 (p. 369), um JSON mínimo (`name: Mark`, `status: active`, `joined: 2003`) sem esquema rígido.

Contratos estritos e frouxos exibem trade-offs espelhados (Tabelas 13-1 e 13-2, pp. 370–372). Contratos estritos garantem fidelidade contratual, versionamento explícito, verificação facilitada em tempo de build e melhor documentação — ao custo de acoplamento forte e sobrecarga de versionamento (os autores listam 'Versionado' simultaneamente como vantagem e desvantagem dos contratos estritos, pois protege chamadores existentes mas gera atrito de migração e manutenção). Contratos frouxos maximizam desacoplamento e evolutividade, mas exigem gestão manual do contrato e funções de aptidão automatizadas para evitar deriva semântica silenciosa.

Em arquiteturas de microsserviços, os contextos delimitados do DDD intensificam o problema. Dois serviços como `ShipToCustomer` e `CatalogCheckout`, com transacionalidade independente, precisam compartilhar informações de domínio como `Customer Address` (Figura 13-3, p. 372). Usar o mesmo stack tecnológico com contrato estritamente tipado — específico de plataforma como RMI ou independente de implementação como gRPC — dá alta fidelidade contratual, mas acopla fortemente ambos os serviços. Em vez disso, dar a cada microsserviço sua própria representação de contexto delimitado e trocar pares chave-valor frouxos em JSON (Figura 13-4, p. 373: `{cust_id: 1234, name: Fred, item_id: 8981}`) atende AMBOS os grandes objetivos de microsserviços: (1) desacoplamento de contexto delimitado para evolução interna independente e (2) desacoplamento de implementação/stack tecnológico permitindo que um serviço migre para outra plataforma ou linguagem sem afetar parceiros — tornando pares chave-valor a 'língua franca da arquitetura de integração' (p. 373). Como a maior desvantagem de contratos frouxos é a 'fidelidade contratual' (contract fidelity), arquitetos combinam payloads frouxos com JSON Schema ou Contratos Orientados ao Consumidor (CDCs, Figura 13-5, p. 374). CDCs invertem o modelo push tradicional para um modelo pull: cada consumidor cria testes de contrato automatizados declarando apenas os campos e intervalos de valor dos quais depende e os entrega ao pipeline de CI/CD do provedor. O provedor mantém todos os testes verdes em cada build, obtendo acoplamento frouxo, rigidez variável por consumidor e evolutividade — exigindo maturidade de engenharia e dois mecanismos interligados (pares chave-valor mais testes CDC, Tabela 13-3, p. 375).

### Princípio: Decida o Rigor do Contrato Antes da Implementação de Transporte
- **Regra:** Ajuste o rigor do contrato por ponto de integração conforme o acoplamento semântico e a cadência de deploy; nunca padronize globalmente RPC estrito ou payloads sem verificação, e combine contratos frouxos de microsserviços com funções de aptidão de Contratos Orientados ao Consumidor no CI/CD.
- **Por que vale:** Contratos estritos garantem fidelidade em tempo de build mas propagam quebras entre contextos delimitados, enquanto contratos frouxos sem verificação falham silenciosamente em produção; CDCs fecham essa lacuna apenas quando os times possuem disciplina de CI/CD para manter os testes dos consumidores sempre verdes.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Contratos formam uma dimensão ortogonal que intercepta o espaço 3D de acoplamento dinâmico de comunicação, consistência e coordenação (Fig. 13-1, p. 366).
- Os tipos de contrato formam um espectro do estrito (XML Schema, JSON Schema, Objeto, RPC incluindo gRPC), passando por GraphQL e REST, até o frouxo (contratos orientados a valores, JSON simples, arrays/mapas KVP) (Fig. 13-2, p. 367).
- Os trade-offs de contratos estritos incluem 'Versionado' tanto nas Vantagens quanto nas Desvantagens (Tabela 13-1, p. 371); contratos frouxos trocam desacoplamento e evolutividade por gestão de contrato e necessidade de funções de aptidão (Tabela 13-2, p. 372).
- Contratos Orientados ao Consumidor invertem o modelo push para um modelo pull onde consumidores entregam testes automatizados rodados no CI/CD do provedor, permitindo rigidez variável e validação de intervalos além de tipos de esquema (Fig. 13-5 e Tabela 13-3, pp. 374–375).

**Inferência:**
- Escolher gRPC em todo lugar em um ecossistema de microsserviços em rápida evolução acopla silenciosamente cadências de deploy entre contextos delimitados que só precisam de poucos identificadores compartilhados.
- A seleção de campos do GraphQL obtém projeção específica por consumidor dinamicamente sem exigir endpoints REST separados por chamador, explicando sua posição intermediária no espectro.

*Todas as quatro listagens de código (Exemplos 13-1 a 13-4) e os exemplos ShipToCustomer / CatalogCheckout e Wishlist / Profile são fundamentados diretamente no Capítulo 13 (pp. 368–375); nenhuma listagem fictícia foi inventada.*

### Exemplo Prático (Criado): Exemplos 13-1 a 13-4: JSON Schema Estrito, Projeção de Subconjunto em GraphQL e Pares Chave-Valor em JSON Frouxo
- **Cenário:** Contrastando como a mesma troca de domínio aparece em três pontos do espectro de contratos: um esquema estrito de ordem financeira (Ex. 13-1), uma projeção GraphQL de Wishlist para Profile (Ex. 13-2 vs. Ex. 13-3) e um payload JSON frouxo de pares chave-valor (Ex. 13-4), além da separação de contextos delimitados entre ShipToCustomer e CatalogCheckout (pp. 368–373).
- **Implementação:** JSON Schema estrito impõe tipos, mínimos numéricos (`shares >= 100`) e chaves obrigatórias em tempo de parse/build. GraphQL permite que Wishlist solicite apenas `name: String` do esquema Profile de 9 campos para que mudanças em `addr1..zip` nunca quebrem Wishlist. JSON frouxo envia pares chave-valor planos (`name`, `status`, `joined`) validados por testes de contrato orientados ao consumidor no CI/CD do provedor.

```text
// Example 13-1. Strict JSON contract (printed p. 368 / PDF p. 386)
{
  "$schema": "http://json-schema.org/draft-04/schema#",
  "properties": {
    "acct": { "type": "number" },
    "cusip": { "type": "string" },
    "shares": { "type": "number", "minimum": 100 }
  },
  "required": ["acct", "cusip", "shares"]
}

// Example 13-2. Customer Wishlist Profile representation (GraphQL, p. 368)
type Profile {
  name: String
}

// Example 13-3. Customer Profile representation (GraphQL, p. 368)
type Profile {
  name: String
  addr1: String
  addr2: String
  addr3: String
  country: String
  state: String
  zip: String
  email: String
  phone: String
}

// Example 13-4. Name-value pairs in JSON (printed p. 369 / PDF p. 387)
{
  "name": "Mark",
  "status": "active",
  "joined": "2003"
}
```

- **Resultado:** Ilustra claramente como avançar para a direita no espectro troca rigidez em tempo de compilação por autonomia de contexto delimitado — e por que combinar payloads frouxos com Contratos Orientados ao Consumidor recupera a verificação automatizada sem sacrificar a evolutividade.

### Como Aplicar
1. 1. Mapeie cada ponto de integração entre serviços separadamente — não imponha uma única tecnologia de contrato (como gRPC) para toda a arquitetura.
2. 2. Avalie o acoplamento semântico e a cadência de deploy entre provedor e consumidor (seus campos evoluem juntos ou pertencem a contextos delimitados distintos com ritmos de release diferentes?).
3. 3. Escolha contratos estritos (JSON Schema, XSD, Protobuf/gRPC) onde fidelidade, verificação em build e semântica coevolutiva superam o custo do acoplamento.
4. 4. Escolha contratos frouxos (JSON simples, mapas KVP, projeções GraphQL) entre contextos delimitados fracamente acoplados ou clientes com release independente.
5. 5. Para contratos frouxos em microsserviços, implemente Contratos Orientados ao Consumidor (modelo pull) para que a suíte de testes de cada consumidor rode automaticamente no pipeline de CI/CD do provedor.
- **Onde usar:** Qualquer arquitetura distribuída que escolhe formatos de integração entre microsserviços, clientes mobile/web externos ou contextos delimitados que evoluem em velocidades diferentes.
- **Quando NÃO usar:** Não adote Contratos Orientados ao Consumidor se os times não tiverem disciplina de CI/CD e costumarem ignorar ou pular testes de contrato quebrados — pontos de integração quebrados permanecerão despercebidos por mais tempo do que com esquemas estritos em tempo de compilação.
- **Verificação:** Todo contrato entre serviços está explicitamente classificado no espectro estrito-a-frouxo com justificativa ligada ao acoplamento semântico e à cadência de release. Contratos frouxos entre microsserviços possuem testes automatizados de CDC integrados ao pipeline de CI/CD do provedor (bloqueando deploys quando vermelhos).

### Trade-Offs e Erros Comuns
- **Contratos Estritos vs. Contratos Frouxos?** Contratos estritos (Tabela 13-1): Fidelidade contratual garantida, Versionado, Verificação mais fácil em tempo de build, Melhor documentação vs. Acoplamento forte, Versionado.
- **Esquemas Impostos pelo Provedor vs. Contratos Orientados ao Consumidor (CDCs)?** Contratos frouxos (Tabela 13-2): Altamente desacoplado, Mais fácil de evoluir vs. Gestão de contrato, Exige funções de aptidão.
- [Erro comum] Escolher um protocolo de transporte como gRPC como padrão arquitetural global antes de analisar quais conexões exigem contratos estritos vs. frouxos.
- [Erro comum] Compartilhar uma classe de domínio canônica (como `Customer`) entre contextos delimitados em vez de trocar valores mínimos.
- [Erro comum] Adotar payloads JSON frouxos sem funções de aptidão automatizadas de CDC, transformando erros de compilação em falhas silenciosas em produção.

### Links
- [extends] **fundamentos-arq/ch06-measuring-and-governing-architecture-characteristics**: Aplica as funções de aptidão arquitetural automatizadas do FSA2 para governar contratos frouxos e Contratos Orientados ao Consumidor em pipelines CI/CD.
- [connects] **aposd/ch04-modules-should-be-deep**: Reforça o ocultamento de informação do APOSD: expor apenas os valores necessários entre contextos delimitados evita amplificação de mudanças.

- **Termos de busca:** strict contracts loose contracts contract spectrum XML Schema JSON Schema gRPC GraphQL REST KVP bounded context consumer-driven contracts CDC pull model fitness functions

---

## §13.2 · Acoplamento por Carimbo (Stamp Coupling): Superacoplamento, Falácia da Banda Larga e Gestão de Workflows Coreografados (376–379)

> **Ideia simples:** O acoplamento por carimbo (stamp coupling) passa uma grande estrutura de dados compartilhada entre serviços quando cada serviço lê ou escreve apenas uma pequena fatia dela. Usado sem critério — como quando Wishlist busca toda a estrutura de 500 KB de Profile só para ler `name` — gera fragilidade a quebras e desperdício gritante de banda (1.000.000 KB/s vs. 400 KB/s); usado intencionalmente, porém, carregar estado de workflow e estado transacional no contrato viabiliza workflows coreografados complexos sem orquestrador central.

O acoplamento por carimbo (stamp coupling) é tanto um padrão distribuído legítimo quanto um antipadrão acidental frequente: um grande documento ou estrutura de dados percorre múltiplos serviços, enquanto cada participante lê ou altera apenas uma pequena parte (Figura 13-6, p. 376). Ele ocorre legitimamente onde existem padrões documentais da indústria — como o documento XML global de itinerário no setor de viagens, passado entre sistemas de reserva, companhias aéreas e hotéis, cada qual atualizando apenas sua própria seção.

Quando aplicado acidentalmente em microsserviços, o stamp coupling provoca duas falhas graves. Primeiro, o superacoplamento (Figura 13-7, pp. 376–377): se o Wishlist Service precisa apenas do `name` do cliente (buscado via `id=123`), mas se acopla de forma estrita a toda a estrutura de Profile (`id`, `name`, `email`, `sms`, `addr1`, `addr2`, `addr3`, `city`, `state`, `zipcode`, `...`) numa tentativa equivocada de 'preparar para o futuro', qualquer mudança em um campo não usado como `state` quebra o contrato de Wishlist. Segundo, a Falácia da Largura de Banda (uma das Falácias da Computação Distribuída: 'a banda é infinita', p. 377): chamadas em memória no monólito escondem o custo de passar objetos grandes, mas na rede, transferir um payload Profile de 500 KB a 2.000 requisições/segundo consome 1.000.000 KB/s para um único tipo de chamada. Retornar apenas o `name` necessário (~200 bytes) reduz o tráfego para razoáveis 400 KB/s — uma redução de 2.500 vezes.

Contudo, o stamp coupling também possui um uso arquitetural legítimo e poderoso: Gestão de Workflows em Coreografia (Figura 13-8, p. 378). Quando escalabilidade ou throughput levam o arquiteto à coreografia (Capítulo 12) num workflow complexo, o contrato pode transportar tanto dados de domínio quanto metadados de workflow (status do workflow, estado transacional, mensagens de erro) dentro de uma fronteira transacional. Cada serviço de domínio atualiza sua fatia do documento e o estado do workflow antes de repassá-lo. Ao final, o receptor inspeciona o contrato para checar sucesso/falha e erros; caso consistência transacional atômica seja necessária numa falha, os serviços retransmitem o contrato aos serviços já visitados para restaurar a consistência. Como o acoplamento semântico não pode ser reduzido por implementação — ele precisa residir em algum lugar —, a Tabela 13-4 (p. 379) sintetiza o trade-off: permitir workflows complexos em soluções coreografadas versus criar acoplamento alto (às vezes artificial) entre colaboradores e potenciais problemas de largura de banda em alta escala.

### Princípio: Nunca Passe Entidades Inteiras 'Por Precaução'; Use Stamp Coupling Apenas para Carregar Estado de Workflow Deliberadamente
- **Regra:** Projete payloads apenas para os atributos que cada consumidor realmente usa (calculando o impacto de payload × req/s na banda) e aceite stamp coupling somente ao trocar deliberadamente maior acoplamento de payload por escalabilidade de workflow coreografado.
- **Por que vale:** Campos não utilizados em um contrato estrito criam fragilidade sem valor e multiplicam o consumo de banda por milhares de vezes, enquanto transportar estado explícito de workflow em um documento realoca intencionalmente o acoplamento semântico inevitável para fora de um orquestrador central.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Stamp coupling passa uma grande estrutura de dados entre serviços quando cada um interage com apenas uma pequena parte — comum em formatos XML padrão de setor como itinerários de viagem (Fig. 13-6, p. 376).
- Acoplar Wishlist estritamente a toda a estrutura de Profile quebra Wishlist sempre que um campo não usado como `state` muda (Fig. 13-7, pp. 376–377).
- Cálculo de banda (p. 377): 2.000 req/s × 500 KB = 1.000.000 KB/s vs. retornar apenas `name` com 200 bytes = 400 KB/s.
- Stamp coupling pode gerenciar workflows coreografados embutindo status do workflow, estado transacional e erros no contrato dentro de uma fronteira transacional, retransmitindo a serviços anteriores para restauração atômica (Fig. 13-8 e Tabela 13-4, pp. 378–379).

**Inferência:**
- Note a pequena imprecisão redacional na p. 377 ('200 bytes per second, for a perfectly reasonable 400 KB'): matematicamente 200 bytes/requisição × 2.000 requisições/segundo = 400.000 bytes/segundo ≈ 400 KB/s, confirmando a redução de 2.500x na largura de banda comparada pelos autores.

*Baseado diretamente no exemplo XML de itinerário de viagens, no cálculo de banda Wishlist/Profile (pp. 376–377) e na fronteira transacional de workflow coreografado (p. 378).*

### Exemplo Prático (Criado): Cálculo de Largura de Banda Wishlist-Profile e Documento de Workflow Coreografado
- **Cenário:** Wishlist Service chama `get profile (id=123)` a 2.000 req/s precisando apenas de `name`, contrastado com passar um documento anotado com estado de workflow entre dois serviços de domínio coreografados dentro de uma fronteira transacional (pp. 376–378).
- **Implementação:** Elimine stamp coupling acidental estreitando o contrato Wishlist–Profile (via projeção GraphQL ou endpoint mínimo) de 500 KB para 200 bytes. Por outro lado, ao eliminar um orquestrador por throughput, incorpore campos explícitos de status de workflow, estado transacional e erros no documento circulante para que os serviços inspecionem ou retransmitam em caso de rollback.

```text
Bandwidth Impact (p. 377):
  Accidental Stamp Coupling : 2,000 req/s × 500 KB    = 1,000,000 KB/s (~1 GB/s)
  Minimal Contract (`name`) : 2,000 req/s × 200 bytes =       400 KB/s (2,500x less)

Choreographed Stamp-Coupled Workflow (Fig. 13-8, p. 378):
  [Client] --in--> [Doc v0: wfState=INIT]
                     --> (Domain Svc A updates slice A + wfState)
                   [Doc v1: sliceA, wfState=STEP1_OK]
                     --> (Domain Svc B updates slice B + wfState)
                   [Doc v2: sliceA, sliceB, wfState=DONE]
  [Client] <--out- (inspect status/errors; on failure rebroadcast for compensation)
```

- **Resultado:** Evita a Falácia da Largura de Banda e quebras frágeis por campos não relacionados em consultas rotineiras, enquanto oferece aos arquitetos um mecanismo deliberado e consciente de trade-offs para gerenciar workflows coreografados complexos.

### Como Aplicar
1. 1. Audite DTOs existentes entre serviços para calcular a proporção de campos efetivamente consumidos versus transmitidos.
2. 2. Multiplique o tamanho do payload pela taxa de pico (`bytes × req/s`) para expor custos ocultos da Falácia da Largura de Banda.
3. 3. Substitua contratos DTO amplos demais por projeções mínimas (subconjuntos GraphQL, respostas REST direcionadas ou payloads frouxos governados por CDC).
4. 4. Adote stamp coupling intencionalmente apenas quando padrões documentais do setor exigirem OU ao coreografar um workflow complexo que exija estado transacional/workflow embutido sem orquestrador central.
- **Onde usar:** Workflows coreografados de alto throughput que precisam propagar estado embutido sem orquestrador central, ou ecossistemas vinculados a documentos XML/JSON padronizados pela indústria.
- **Quando NÃO usar:** Nunca use stamp coupling para consultas simples ponto a ponto ('preparar para o futuro' retornando uma entidade inteira) nem em taxas extremas de requisições onde documentos grandes saturem a largura de banda da rede.
- **Verificação:** Nenhum consumidor recebe campos de entidade não utilizados em chamadas frequentes sem um ADR explícito justificando o stamp coupling. Workflows coreografados com stamp coupling definem explicitamente propagação de erros e semântica de retransmissão para rollback dentro de sua fronteira transacional.

### Trade-Offs e Erros Comuns
- **Payloads Mínimos Projetados vs. Stamp Coupling Deliberado para Coreografia?** Vantagem (Tabela 13-4): Permite workflows complexos em soluções coreografadas. Desvantagens (Tabela 13-4): Cria acoplamento alto (às vezes artificial) entre colaboradores; Pode gerar problemas de largura de banda em alta escala.
- [Erro comum] Retornar um registro inteiro de entidade 'caso o consumidor precise de outros campos no futuro', fazendo mudanças não relacionadas de esquema quebrarem serviços a jusante.
- [Erro comum] Ignorar a largura de banda cumulativa na rede (`payload × req/s`) porque desenvolvedores estão acostumados a referências em memória de custo quase zero num monólito.

### Links
- [extends] **fundamentos-arq/ch09-foundations**: Quantifica a Falácia nº 3 da Computação Distribuída do FSA2 ('A banda é infinita') com o cálculo Wishlist–Profile de 500 KB × 2.000 req/s.
- [connects] **arch-hard-parts/ch12-transactional-sagas**: Mostra como stamp coupling deliberado carrega estado transacional e de workflow em sagas coreografadas do Cap. 12 sem orquestrador.

- **Termos de busca:** stamp coupling over-coupling bandwidth fallacy 500 KB 2000 req/s 1000000 KB/s 400 KB/s Wishlist Profile workflow management choreography transactional boundary

---

## §13.3 · Saga da Sysops Squad: Gerenciando Contratos de Chamados e ADR-13 (App Mobile dos Especialistas) (379–380)

> **Ideia simples:** O rigor de um contrato deve obedecer tanto ao acoplamento semântico quanto às restrições externas de deploy. No workflow de chamados da Sysops Squad, Addison e Sydney escolhem contratos estritos entre o Ticket Orchestrator e os serviços fortemente coevolutivos Ticket Management e Ticket Assignment, contratos assíncronos frouxos para Notification e Survey e — crucialmente — um contrato frouxo de pares chave-valor com mecanismo de extensão temporária para o App Mobile dos Especialistas porque a aprovação na loja pública de aplicativos atrasa os releases mobile.

Na cena final da saga Sysops Squad (terça-feira, 10 de maio, 10:10, pp. 379–380), Addison desenha a topologia de contratos de todo o workflow de gerenciamento de chamados (Figura 13-9, p. 380) e a revisa com Sydney durante um café. Em vez de aplicar uma política única de contratos, cada conexão recebe rigor conforme o grau de coevolução semântica e a velocidade de deploy do colaborador.

Entre o Ticket Orchestrator e os dois serviços centrais de chamados — Ticket Management (contendo `Ticket Creation` e `Ticket Completion`, chamado sincronamente) e Ticket Assignment (chamado assincronamente) — os contratos são **Estritos (Tight)**. Seus dados têm alto acoplamento semântico e mudam juntos: adicionar novos tipos de chamado exige sincronização imediata de Ticket Assignment. Já as conexões assíncronas do Ticket Orchestrator com Notification Service (`Customer Notification`) e Survey Service (`Customer Survey`) usam contratos **Frouxos (Loose)**, pois suas informações mudam mais devagar e não se beneficiam de acoplamento frágil.

Sydney nota um caso sutil: nominalmente, a comunicação bidirecional entre o Ticket Orchestrator e o Aplicativo Mobile dos Especialistas da Sysops tem forte afinidade semântica com a atribuição de chamados — não deveria usar contrato estrito também? Addison elogia a observação e explica a restrição operacional decisiva: o aplicativo mobile é publicado por meio de uma **loja pública de aplicativos (app store)**, cujo processo de aprovação impõe atrasos imprevisíveis de deploy. Acoplar o orquestrador fortemente a um cliente retido pela loja travaria a evolução do backend. Por isso, eles adotam um contrato **Frouxo (Loose)** de pares chave-valor com mecanismo de extensão temporária e documentam a decisão, as consequências e o gatilho de revisão no ADR-13 (p. 380).

### Princípio: Assimetria de Cadência de Deploy Sobrepõe Afinidade Semântica em Favor de Contratos Frouxos
- **Regra:** Mesmo quando dois colaboradores compartilham semântica de domínio fortemente acoplada, use um contrato frouxo e extensível sempre que um gatekeeper externo (como loja pública de aplicativos ou ciclo de terceiros) impedir deploy sincronizado.
- **Por que vale:** Contratos estritos pressupõem que ambas as pontas evoluam e sejam implantadas juntas; quando um lado sofre atraso externo de aprovação, contratos frouxos somados a lógica explícita de validação impedem que o cliente mais lento bloqueie todo o backend.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Na Figura 13-9 (p. 380), o Ticket Orchestrator usa contratos Tight com Ticket Management (síncrono) e Ticket Assignment (assíncrono), e contratos Loose com Notification Service (assíncrono), Survey Service (assíncrono) e o Aplicativo Mobile do Especialista Sysops (síncrono bidirecional).
- O ADR-13 ('ADR: Loose Contract for Sysops Squad Expert Mobile Application', p. 380) registra o Contexto (atrasos de deploy na loja pública de apps), a Decisão (contrato frouxo de pares chave-valor + mecanismo temporário de extensão) e as Consequências (revisitar se a loja permitir deploy mais rápido/contínuo; mais lógica de validação contratual deve residir no orquestrador e no aplicativo mobile).

**Inferência:**
- Note que a Figura 13-9 comprova que o rigor do contrato é de fato ortogonal ao transporte síncrono/assíncrono: Ticket Assignment é assíncrono porém Tight, enquanto o App Mobile dos Especialistas é síncrono porém Loose.

*Estrutura completa do ADR-13 e topologia de contratos da Sysops Squad da Figura 13-9 extraídas diretamente das pp. impressas 379–380 (pp. PDF 397–398).*

### Exemplo Prático (Criado): ADR-13: Contrato Frouxo para o Aplicativo Mobile dos Especialistas da Sysops Squad
- **Cenário:** A Sysops Squad mapeia o rigor contratual em todas as cinco arestas de integração do Ticket Orchestrator e documenta a decisão não óbvia de manter frouxo o contrato do Aplicativo Mobile dos Especialistas apesar da alta afinidade semântica com Ticket Assignment (pp. 379–380).
- **Implementação:** Atribua contratos Tight a Ticket Management (síncrono) e Ticket Assignment (assíncrono), contratos Loose a Notification Service (assíncrono) e Survey Service (assíncrono), e um contrato Loose de pares chave-valor com mecanismo de extensão ao App Mobile dos Especialistas — movendo a lógica de validação contratual para o orquestrador e para o aplicativo mobile.

```text
ADR: Loose Contract for Sysops Squad Expert Mobile Application (printed p. 380 / PDF p. 398)

Context:
  The mobile application used by Sysops Squad experts must be deployed through the
  public app store, imposing delays on the ability to update contracts.

Decision:
  - We will use a loose, name-value pair contract to pass information to and from
    the orchestrator and the mobile application.
  - We will build an extension mechanism to allow temporary extensions for
    short-term flexibility.

Consequences:
  - The decision should be revisited if the app store policy allows for faster
    (or continuous) deployment.
  - More logic to validate contracts must reside in the orchestrator and mobile
    application.
```

- **Resultado:** Desacopla os releases do backend de chamados dos atrasos de revisão da loja pública de aplicativos, mantendo fortemente verificados os serviços internos de chamados que coevoluem juntos.

### Como Aplicar
1. 1. Desenhe cada aresta de colaborador ao redor do orquestrador ou hub de workflow, marcando modo de transporte (síncrono vs. assíncrono) e gatekeepers de deploy.
2. 2. Aplique contratos Tight a colaboradores internos que compartilham semântica volátil de domínio e fazem deploy sob seu próprio CI/CD.
3. 3. Aplique contratos Loose a serviços periféricos de mudança lenta (notificações, pesquisas) e a clientes com barreiras externas de deploy (lojas de apps, APIs de parceiros).
4. 4. Documente cada escolha não óbvia de rigor em um ADR que nomeie explicitamente tanto o ônus extra de validação quanto a condição de revisão.
- **Onde usar:** Workflows mistos internos e externos que combinam microsserviços centrais altamente coevolutivos, serviços auxiliares de notificação/pesquisa e clientes mobile distribuídos via lojas de aplicativos.
- **Quando NÃO usar:** Não assuma a lógica extra de validação de contratos frouxos se o cliente fizer deploy contínuo sob seu próprio controle (ex.: frontend web interno implantado junto com o backend) e compartilhar forte acoplamento de domínio.
- **Verificação:** O ADR-13 registra explicitamente tanto o mecanismo de extensão temporária quanto a obrigação de lógica de validação no orquestrador + app mobile. Cada aresta no diagrama de workflow justifica independentemente seu transporte síncrono/assíncrono E o rigor tight/loose do contrato.

### Trade-Offs e Erros Comuns
- **Contrato Tight vs. Loose para o App Mobile dos Especialistas da Sysops Squad (ADR-13)?** O contrato mobile frouxo ganha flexibilidade de deploy e protege a cadência do backend contra atrasos da loja pública, ao custo de lógica extra de validação contratual tanto no orquestrador quanto no cliente mobile. O rigor heterogêneo por aresta casa com o verdadeiro perfil de acoplamento de cada conexão em vez de forçar um compromisso único para tudo.
- [Erro comum] Presumir que chamadas síncronas precisam ser sempre estritas e assíncronas sempre frouxas (a Fig. 13-9 mostra ambas as exceções: Ticket Assignment assíncrono+Tight e App Mobile síncrono+Loose).
- [Erro comum] Esquecer de documentar um gatilho de revisão no ADR quando a decisão depende de uma restrição externa como a política de revisão da loja de aplicativos.

### Links
- [extends] **fundamentos-arq/ch19-architecture-decisions**: Aplica a disciplina de ADRs do FSA2 (Contexto, Decisão, Consequências) no ADR-13 para documentar restrições da loja de apps e gatilhos de revisão.
- [connects] **working-effectively-legacy-code/ch04-the-seam-model**: Usa pontos de extensão frouxos como costuras evolutivas protegendo a cadência do backend de clientes mobile com deploy lento.

- **Termos de busca:** Sysops Squad Ticket Orchestrator Ticket Management Ticket Assignment Notification Service Survey Service Expert Mobile App public app store ADR-13 loose contract name-value pair

---

## Todas as 9 Figuras Inspecionadas (Redesenhos Originais)

### Figure 13-1 (p. 366, PDF 384) — Espaço tridimensional de interseção das forças de mensageria em arquiteturas distribuídas
- **O que mostra:** O cubo 3D de acoplamento dinâmico de quantum (Comunicação: Síncrona–Assíncrona, Consistência: Atômica–Eventual, Coordenação: Orquestrada–Coreografada) interceptado ortogonalmente por Contratos como quarta dimensão.
- **Como ler:** Leia os três eixos externos como o espaço de design de sagas do Capítulo 12 e o plano roxo transversal como o eixo de contratos estrito-a-frouxo aplicável independentemente em qualquer vértice.
- **Insight:** O rigor do contrato é ortogonal a transporte, consistência e coordenação — é possível combinar mensageria assíncrona com contratos estritos ou chamadas síncronas com contratos frouxos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-1.svg

```text
Consistency (Atomic..Eventual) x Communication (Sync..Async) x Coordination (Orch..Chor) intersected by Contracts (Strict..Loose)
```

### Figure 13-2 (p. 367, PDF 385) — O espectro de tipos de contratos, de estritos a frouxos
- **O que mostra:** Um contínuo de contratos Estritos (XML Schema, JSON Schema, Objeto, RPC incluindo gRPC), passando por formatos intermediários (GraphQL, REST), até contratos Frouxos (contratos orientados a valores, JSON simples, arrays/mapas KVP).
- **Como ler:** Mova-se para a esquerda para maior fidelidade em tempo de compilação/build e acoplamento mais forte; mova-se para a direita para menor acoplamento e evolução independente mais fácil.
- **Insight:** Contratos formam um espectro, não uma escolha binária — arquitetos escolhem o rigor exato necessário por ponto de integração.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-2.svg

```text
STRICT [XML Schema, JSON Schema, Object, RPC/gRPC] <---> [GraphQL, REST] <---> LOOSE [Value-driven, Simple JSON, KVP arrays/maps]
```

### Figure 13-3 (p. 372, PDF 390) — Dois serviços que precisam compartilhar informações de domínio sobre o cliente
- **O que mostra:** Os microsserviços ShipToCustomer e CatalogCheckout, cada um encapsulando seu próprio banco de dados e referenciando um conceito Customer entre contextos delimitados.
- **Como ler:** Observe que ambas as caixas contêm um conceito Customer, mas pertencem a contextos delimitados distintos de entrega e checkout com necessidades internas diferentes.
- **Insight:** Compartilhar um único contrato rígido de Customer entre contextos delimitados acopla ambos os times a mudanças em atributos relevantes apenas para um contexto.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-3.svg

```text
[ShipToCustomer (Customer + DB)] <== shared concept ==> [CatalogCheckout (Customer + DB)]
```

### Figure 13-4 (p. 373, PDF 391) — Microsserviços com sua própria representação semântica interna podem passar valores em mensagens simples
- **O que mostra:** ShipToCustomer e CatalogCheckout mantendo representações internas independentes de cliente enquanto trocam apenas um payload JSON mínimo (`cust_id: 1234`, `name: Fred`, `item_id: 8981`).
- **Como ler:** Compare os modelos internos ricos dentro de cada contexto delimitado com o pequeno cartão JSON de três campos que cruza a fronteira.
- **Insight:** A autonomia de contextos delimitados prospera quando apenas valores mínimos compartilhados cruzam a rede, em vez de grafos de objetos internos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-4.svg

```text
[ShipToCustomer internal model] <-- {cust_id:1234, name:Fred, item_id:8981} --> [CatalogCheckout internal model]
```

### Figure 13-5 (p. 374, PDF 392) — Contratos orientados ao consumidor mantêm provedor e consumidores sincronizados via governança arquitetural automatizada
- **O que mostra:** Três times consumidores definindo suítes individuais de testes de contrato e entregando-as ao pipeline de CI/CD de um único Provedor.
- **Como ler:** Siga as setas verdes da direita para a esquerda: cada consumidor envia apenas as verificações contratuais que precisa, e o provedor mantém todas as três suítes verdes a cada build.
- **Insight:** CDCs invertem os contratos para um modelo pull, combinando payloads frouxos com verificação automatizada no build e rigidez sob medida por consumidor.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-5.svg

```text
[Provider Service + CI/CD (Tests A, B, C)] <--- Contract+Tests --- [Consumer A / B / C]
```

### Figure 13-6 (p. 376, PDF 394) — Acoplamento por carimbo entre quatro serviços
- **O que mostra:** Um documento compartilhado multisseção passando sequencialmente por quatro serviços, onde cada serviço preenche ou lê apenas sua própria seção codificada por cor.
- **Como ler:** Acompanhe Doc v0 até Doc v4 da esquerda para a direita enquanto os Serviços 1..4 preenchem uma faixa horizontal por vez.
- **Insight:** Cada colaborador carrega o documento inteiro embora interaja com apenas uma fatia pequena — útil em itinerários XML padronizados, arriscado quando acidental.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-6.svg

```text
Doc v0 -> Svc1 -> Doc v1 -> Svc2 -> Doc v2 -> Svc3 -> Doc v3 -> Svc4 -> Doc v4
```

### Figure 13-7 (p. 377, PDF 395) — O Wishlist Service está acoplado por carimbo ao Profile Service
- **O que mostra:** Wishlist Service chamando `get profile (id=123)` e recebendo todos os 10+ campos de Profile (`id`, `name`, `email`, `sms`, `addr1..3`, `city`, `state`, `zipcode`, `...`) embora leia apenas `name`.
- **Como ler:** Note o destaque em vermelho em `name` à esquerda contra toda a estrutura de 500 KB retornada à direita, gerando 1.000.000 KB/s a 2.000 req/s.
- **Insight:** O stamp coupling acidental cria tanto fragilidade a quebras (mudar o campo não usado `state` quebra Wishlist) quanto enorme desperdício de rede (2.500x mais banda).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-7.svg

```text
[Wishlist (needs: name)] --get profile(id=123)--> [Profile] --returns ALL fields (500 KB)--> [Wishlist]
```

### Figure 13-8 (p. 378, PDF 396) — Usando acoplamento por carimbo para gerenciamento de workflow
- **O que mostra:** Um contrato circulante carregando estado de workflow/transacional e seções de domínio através de dois serviços de domínio coreografados dentro de uma Fronteira Transacional tracejada, devolvendo o status final ao chamador.
- **Como ler:** Siga a seta verde de entrada em v0, passando por Domain Svc A (v1) e Domain Svc B (v2), e retornando pela seta dourada superior com status/erros finais.
- **Insight:** Embutir o estado do workflow em um contrato com stamp coupling permite que serviços coreografados executem workflows complexos sem o gargalo de um orquestrador central.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-8.svg

```text
Request -> [Transactional Boundary: Doc(WF+A+B) -> SvcA -> Doc -> SvcB -> Doc] -> Return status/errors
```

### Figure 13-9 (p. 380, PDF 398) — Tipos de contratos entre colaboradores no workflow de gerenciamento de chamados
- **O que mostra:** O Ticket Orchestrator da Sysops Squad ligado via contratos Tight a Ticket Management (síncrono) e Ticket Assignment (assíncrono), e via contratos Loose a Notification Service (assíncrono), Survey Service (assíncrono) e o Aplicativo Mobile do Especialista Sysops (síncrono bidirecional).
- **Como ler:** Setas sólidas indicam chamadas síncronas e pontilhadas indicam mensageria assíncrona; selos vermelhos marcam contratos Tight e selos verde-água marcam contratos Loose.
- **Insight:** Tanto o transporte (síncrono/assíncrono) quanto o rigor contratual (tight/loose) variam independentemente por colaborador — atrasos da loja de apps forçam o App Mobile dos Especialistas a permanecer Loose.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-9.svg

```text
Customer -> Ticket Orchestrator <=Loose=> Expert Mobile App; Orchestrator -> TicketMgmt(sync/Tight), TicketAssign(async/Tight), Notification(async/Loose), Survey(async/Loose)
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [CONFIRMS] Especificação AsyncAPI v3.1.0 (Jan 2026) e Pact Broker v2.125.0 (Nov 2026): Contratos Assíncronos Multiformato e Verificação CI em Modelo Pull (2026-01-31)
- **Fonte primária:** https://github.com/asyncapi/spec/releases/tag/v3.1.0 (AsyncAPI Initiative (Linux Foundation) & Pact Foundation · AsyncAPI Official GitHub Release v3.1.0 (paired with Pact Broker v2.125.0))
- **O que mudou:** O AsyncAPI v3.x (chegando à v3.1.0 em jan 2026) desacoplou canais, operações e schemas multiformato (JSON Schema, Avro, Protobuf) tanto para pub/sub quanto request/reply, enquanto o Pact Broker (v2.125.0 em nov 2026) e o Bi-Directional Contract Testing consolidaram a verificação automatizada em modelo pull no CI/CD para HTTP/REST e fluxos assíncronos (Kafka, SQS, SNS).
- **Relação com o Cap. 5:** Confirma fortemente a tese de Contratos Orientados ao Consumidor do Capítulo 13 (Fig. 13-5, Tabela 13-3): o ferramental atual valida payloads frouxos e eventos no CI/CD tanto em transporte síncrono quanto assíncrono sem impor classes compartilhadas monolíticas.
- **Ação prática:** Combine definições de canais AsyncAPI 3.1+ com checagens Pact CDC ou Bidirecionais no CI do provedor para impor payloads 'need to know' do Cap. 13 tanto em bordas REST quanto Kafka/SQS.
