# Roteiro de engenharia

Fonte: `~/Downloads/Caetech_Bodyworks_v0.16.pdf`, páginas 208–213. Os requisitos
funcionais aprovados nas revisões anteriores continuam válidos. Esta sequência não
declara viabilidade ou compatibilidade com Automation.

## Prioridade vigente · editor funcional por regiões · 08/12/2026

Decisão do Valnez: priorizar uma ferramenta utilizável e coerente, descartando ideias
que compliquem o fluxo, sem pedir aprovações a cada etapa. O objetivo atual é modelar
o exterior de um carro no app independente; SDK/F2 não bloqueiam esse uso.

**Fluxo principal implementado:** Novo abre uma carroceria completa para edição;
quatro silhuetas, proporções, cabine sobre a base, frente/traseira nas extremidades,
aberturas de roda e para-lamas nos eixos. Seleção na malha ou lista de partes, alças,
campos, prévia de detalhes, desfazer/refazer, arquivo, recuperação e GLB.
A silhueta muda imediatamente; detalhes adicionados são preservados ao trocar a base.

A montagem por bordas de 07/12 fica como laboratório anterior, não como interação
padrão. Os estudos desse modo e do editor por seções continuam preservados.
Não migrar silenciosamente um estudo recuperado. Dimensões guiadas alteram regiões
coerentes da mesma pele, sem crescer uma cabine para trás ou uma aba pelo assoalho.

Limites atuais: vidros visuais com material próprio, sem interior/vedação; rodas de
referência não entram no GLB; não há portas articuladas, entradas de ar vazadas ou
certificação G2/auto-interseção geral. O laboratório avançado conserva duas falhas
anteriores em refino/window-loading. Fases abaixo são critérios de engenharia,
não instrução para bloquear o fluxo local funcional esperando o SDK.

## F0 · Auditoria — em andamento

Inventariar versão-alvo e SDK do Automation, CCC, dependências, fontes e ambientes;
registrar riscos e contrato inicial. **Gate:** fontes e ambiente reproduzíveis.

## F1 · Geometry Lab — núcleo local implementado, validação geral pendente

Núcleo geométrico mínimo: curvas, loft, referências, tesselação, simetria e regeneração
determinística. **Gate:** invariantes e provas geométricas repetíveis.

## F2 · Compatibility Lab — pendente

Produzir um body mínimo selecionável no jogo, usando asset e procedimento rastreáveis.
Pode começar junto com F1 se houver referência adequada. **Gate:** importação e requisitos
básicos comprovados na versão-alvo.

## F3 · Editor Foundation — editor local existente, gate de produção pendente

Viewport, comandos, histórico, arquivos locais e recuperação já foram prototipados.
Ainda não atende ao gate de salvar, reabrir, editar, desfazer e recuperar em plataformas
com suporte comprovado. Não tratar o estado atual como fundação de produção.

## F4 · Core Body Modeling — exterior guiado implementado, gate de produção pendente

Volumes, arcos, greenhouse, habitáculo e fechamentos. **Gate:** carroceria básica completa
com materiais e fechamentos.

## F5 · Design Suite — ferramentas avançadas locais, gate de produção pendente

Linhas, escultura, painéis e acabamento. **Gate:** operações não destrutivas demonstradas
em casos angulares e orgânicos.

## F6 · Production Suite — não iniciado

UV, morph, famílias, LOD e pacote conforme contrato verificado. **Gate:** exportação
reproduzível e requisitos comprovados no SDK.

## F7 · Advanced Architecture — não iniciado

Bridge, volumes complexos e cab-over. Recursos avançados são aprovados individualmente.

## Composição modular · inventário e prioridade · 2026-12-07

Prioridade aprovada nesta conversa: entregar o conjunto para um teste único do Valnez.
Fluxo: selecionar parte → escolher forma → prévia → adicionar/conectar → ajustar alças.
Encaixe na borda pertinente por padrão, com troca explícita de borda se necessário.
Duplicar é recurso secundário; pares laterais usam simetria. Módulo é parte da forma;
seção é perfil de controle. Inventário executável: src/core/module-catalog.ts.

| Família / forma | Encaixe sugerido e comportamento inicial | Estado |
| --- | --- | --- |
| Volume / extensão | Traseira; prolonga seção de encaixe | Inicial disponível |
| Nariz | Dianteira; terminação mais baixa/estreita | Inicial disponível |
| Cauda | Traseira; afilamento | Inicial disponível |
| Cabine / canopy | Traseira do módulo selecionado; elevação abaulada, base inferior preservada | Inicial disponível; sem vidros |
| Compartimento traseiro | Traseira; elevação da cobertura | Inicial disponível; sem caçamba oca |
| Para-lama | Lateral externa; expansão abaulada e espelhada | Inicial disponível; sem recorte ou encaixe por eixo |
| Pontão | Lateral externa; expansão larga e espelhada | Inicial disponível |
| Canal | Lateral externa; vale entre superfícies | Inicial disponível; sem passagem de ar |
| Soleira / saia | Lateral externa; prolongamento rebaixado | Inicial disponível |
| Cobertura / carenagem | Traseira; superfície alongada/abaulada | Inicial disponível |
| Lâmina / splitter | Dianteira da parte selecionada | Forma inicial; sem aerodinâmica calculada |
| Difusor | Traseira; prolongamento ascendente | Forma inicial; escolher borda inferior pertinente |
| Spoiler | Traseira; terminação curta/elevada | Forma inicial; aerofólio com suportes futuro |

Base neutra de um volume e exemplo de frente com nariz/canais/para-lamas disponíveis
em Macro → Volumes. Seleção por clique na malha ou painel; contorno selecionado,
alças de dimensões com arraste/teclado, enquadramento, nome, remoção, histórico,
arquivo/recuperação e GLB. Prévia translúcida é transitória: não entra em arquivo ou
exportação. Pontos, alças Bézier e tratamento inicial de tangentes em seção recolhida.

### Limites e evolução

O catálogo contém superfícies paramétricas iniciais, não sistemas funcionais prontos.
A borda livre é compartilhada, sem soldagem por proximidade; borda ocupada impede
adicionar e explica como prosseguir. Não une duas peças já existentes arbitrariamente.
As dimensões locais podem mover bordas compartilhadas e deformar o vizinho.
Tratamento de tangentes não certifica G1/G2. Não há garantia geral de auto-interseção.
Cabine segue o módulo selecionado; encaixe sobre um volume existente exige evolução
topológica própria. Formas laterais usam borda livre, não reconhecimento de eixos.

Não converter estudos convencionais automaticamente. O caminho modular substitui a
geração convencional e ainda não integra seus recortes, rodas e tratamentos. Vidros,
portas/capôs e entradas reais exigem integração posterior; aerofólio com suportes e
caçamba oca também. Validação do conjunto pelo Valnez continua pendente.

## Sequência anterior de engenharia (referência)

Prioridade aprovada: desenvolver o builder independente. SDK/Automation e F2 ficam
adiados, sem bloquear a evolução do editor. F0 continua para os aspectos locais.

Sequência acordada com o Valnez:

Pendência identificada em 2026-12-06: Macro → Silhueta e cabine ainda reutiliza a
linha central e sua influência transversal. Deve comandar o perfil geral dos volumes
e das transições, preservando refinamentos locais; não está implementado como tal.

1. Concluir as correções das design lines: curva final coerente com as alças, loops,
   junção Silhouette/Greenhouse, simetria, edição previsível e persistência. O caso das
   alças colineares deve produzir um trecho reto também na malha. Validar manualmente.
2. Consolidar as três camadas pela revisão funcional aprovada V0.10 do PDF cumulativo
   V0.16 (página PDF 115), que atualiza a organização inicial das páginas 7/83:
   - Macro: arquitetura, volumes/segmentos, proporções, postura, silhueta, loops e greenhouse.
   - Meso: superfícies, musculatura, linhas de caráter, extremidades e fluxo.
   - Micro: vincos, raios, juntas/divisões, vidros, portas, recortes e acabamento.
   A edição por pontos/Bézier é uma interação compartilhada. Não usar seu mecanismo
   como critério único para colocar uma ferramenta em Micro. Registrar por controle se
   já existe, precisa ser movido/refinado ou permanece futuro; alinhar a interface.
3. Refinar os comportamentos com um campo por linha para **Tratamento da transição**:
   Marcada, Arredondada ou Integrada. Conferir intensidade, largura de influência e raio
   quando aplicáveis. A especificação prevê G0/Sharp, G1/Smooth e G2/Flowing (página PDF
   111); o modo integrado exige prova de continuidade de curvatura antes de declarar G2.
   Os três estados devem alterar geometria de forma verificável, além do shading.
4. Validar de ponta a ponta com um body de hatchback moderno de cinco portas, sem marca:
   proporções e balanços, cabine/greenhouse, teto, ombro e cintura, superfícies das
   extremidades, linhas com os três tratamentos e refinamentos suportados. Salvar,
   reabrir, desfazer/refazer e alternar camadas sem perder os controles. Usar vistas
   ortográficas, 3D e reflexos para avaliar forma e continuidade; validar com o Valnez.

F1 continua em validação: testes atuais não cobrem toda auto-interseção nem aprovam
continuidade G2. Não alterar eixos/origem nesta sequência. Ao abrir prévia a pedido,
usar modelo básico resetado (`npm run preview`); o botão Hatchback abre o estudo específico de validação sem mudar a inicialização básica.

## Reposicionamento sem perda de funcionalidades · 0.8

| Funcionalidade | Destino | Estado |
| --- | --- | --- |
| Arquitetura, motor, cabine e escalas dos volumes | Macro → Volumes | Preservada; envelopes Bézier continuam disponíveis. |
| Inserir, duplicar e excluir seções; dimensões e posição | Macro → Seções e árvore compartilhada | Preservada, com IDs e histórico. |
| Silhouette, Greenhouse e controles transversais do teto | Macro → Silhueta e cabine | Reposicionada. |
| Beltline, Shoulder, Rocker e Assoalho | Meso → Linhas de design | Reposicionada; loops e arcos mantidos. |
| Character Lines: relevo, rebaixo, influência e continuidade | Meso → Linhas de design → Relevos e rebaixos | Preservada. |
| Campos longitudinais de altura, largura e ombro | Meso → Transições; Macro → Seções | Preservados sobre a mesma malha. |
| Perfil transversal e deslocamentos | Meso → Perfis de superfície | Reposicionados. |
| Tensão, pontos, vincos e refino local | Micro → Refino do perfil | Preservados; ajustes também contextualizados nas linhas. |
| Caixas/arcos de roda e fenders | Meso → Arcos de roda; atalho na árvore | Recortes editáveis por eixo, crista/influência e seções locais do fender, perfis de expansão e acabamento da borda. |
| Marcada, Arredondada, Integrada | Micro → Tratamento de linhas | Implementação inicial geométrica, reversível para refino do perfil. |
| Bézier, densidade, gizmos, câmera, histórico, arquivos e exportações | Compartilhado | Preservados. |
| Composição livre por segmentos e volumes adicionais | Macro | Pendente; o protótipo ainda tem três massas fixas. |
| Escultura regional, extremidades avançadas e spoilers | Meso | Mantidos como evolução futura. |
| Juntas, painéis, portas, vidros, recortes e fillet com raio exato | Micro | Mantidos como evolução futura. |
| Análise de curvatura, linguagem, variantes e referências | Transversal / Design Intelligence | Mantidas como evolução futura. |
| UV, morphs, famílias, LOD e exportação de produção | Transversal / Production Suite | F6 mantida; não é o contrato atual de GLB/FBX. |
| Integração Automation / SDK | Adapter de integração | Adiada pelo Valnez; não removida. |

A classificação não torna automaticamente implementadas as funções futuras. O hatchback
compacto de validação está disponível pelo botão Hatchback e pelo arquivo em examples.
Validação automatizada das funções atuais não equivale à validação manual do Valnez nem
à aprovação integral de F1/F4/F5. O hatchback ainda não tem portas/vidros detalhados.

## Bases e alcance das junções · evolução local da 0.8

Disponíveis como autoria inicial: hatch contemporâneo, SUV contemporâneo, sedã
contemporâneo, hatch clássico e LMH genérico. A base LMH traz cabine compacta,
capô rebaixado e ombros elevados sobre os dois eixos. As bases acrescentam seções de nariz, borda de capô e
coluna A; não criam contratos por estilo nem restrições persistentes no projeto.
Junções laterais com frente/traseira agora aceitam X/Y/Z com fechamento compartilhado.
Composição por segmentos livres, escultura regional e extremidades avançadas continuam
no inventário futuro. As bases e a regressão local não aprovam F1/F4/F5.


## Próxima etapa pedida · loops de aberturas e divisões

Vedação sem Refinar tenta contorno mais preciso, com fallback validado nos recortes
delicados; usuário informou melhora na conferência visual.

Acabamento da vedação entregue com perfil arredondado e material fosco, preservando
chapa, vidro e contornos. Validado em malha fechada, cantos côncavos, GLB e Electron;
conferência visual no estudo específico do usuário continua pendente.

Refinar carroceria entregue como processamento reversível: interpolações de perfil,
alças Bézier, coluna B e molduras, com validação prévia e processamento em worker.
Mantém nós/seções e vincos; não substitui reconstrução completa de superfícies,
redes livres de painéis nem continuidade G2 medida.

Geração inicial de janelas passou a ajustar automaticamente a faixa útil da cabine,
pilares, cantos, margens e acabamento. A divisão lateral regenera um ou dois vidros;
o resultado continua sendo autoria Bézier para retoques e participa do histórico.

Desenho das janelas migrou para loops Bézier no próprio canvas, usando os controles
das linhas existentes. Edição simétrica, subdivisão e histórico funcionam. O recorte
é local, permite contornos simples côncavos e reconstrói a moldura; vidro plano usa
normal própria. Redes livres de juntas e separação física de painéis seguem pendentes.

Incremento entregue: contornos de janela com quatro pontos, rebaixo e planificação;
meridianos frontal/traseiro da silhueta; integração interpolada entre arcos das
linhas de design; Surface Flow inicial entre Character Lines, com dependências
acíclicas e região de influência. Design Flow através de peças extraídas, curvas
livres de aberturas, juntas conectadas e G2 medido continuam pendentes.

Primeira entrega paramétrica: janelas laterais integradas em faixa, colunas A/B/C,
moldura e materiais separados. A faixa padrão acompanha a cabine entre Greenhouse
e Beltline; opção Beltline → Shoulder disponível. Isso não substitui o editor livre
de loops por pontos descrito abaixo.

Implementação inicial disponível em Micro → Vidros e painéis: ferramenta de desenho
por pontos para criar loops fechados e editar seus pontos/alças. Primeiro uso:
vãos de vidro com abertura real na carroceria. Segundo uso: contornos de painéis
para separações de portas, para-lamas, para-choques e outras divisões. O desenho
persiste e permite desfazer/refazer, distinguindo vidro de painel extraído.
Domínio atual: chapa superior/lateral; painéis deixam encaixe fechado, não interior.
Redes gerais de juntas e cortes nas tampas/assoalho continuam pendentes.
Não declarar portas funcionais, espessura industrial ou cortes booleanos robustos
antes das provas de superfície e topologia correspondentes.


## Prioridade vigente · 2026-12-05

Direção aprovada e detalhes: [decisões do fluxo](docs/decisoes.md#2026-12-05--fluxo-rascunho--modelagem--finalização).
Esta seção prevalece sobre a ordem histórica de “Próximo trabalho”, preservando
seus critérios técnicos e o inventário. Não altera os gates F0–F7.

1. Resolver a carroceria utilizável: primeiro refinar ajustes e integração das caixas
   de roda com a chapa (prioridade do Valnez nesta retomada); depois para-brisas/vidros
   restantes, cortes de portas e separação de painéis. Conferir o conjunto no estudo
   de validação, com persistência, histórico e malha exportada.
2. Detalhar e implementar Rascunho → Modelagem → Finalização: desenho lateral
   iniciado por rodas/volumes, medidas reais de pneus, quatro canvases ortográficos,
   passos explicativos, geração 3D e acesso à modelagem existente.
3. Implementar atribuição de paintslots na Finalização e adequar o FBX ao contrato
   combinado com o importador de bodies. Validar exportação/importação e jogo quando
   o suporte estiver disponível. O importador é dependência externa sem prazo informado.

## Pendências frente à referência cumulativa e ao novo fluxo

Leitura documental do PDF V0.16 e dos registros locais em 2026-12-05; não é auditoria
integral do código nem nova certificação de recursos. Páginas abaixo são páginas do
arquivo PDF, pois a numeração impressa das revisões antigas pode divergir.

| Frente | Base e estado documentado | Trabalho pendente / evidência necessária |
| --- | --- | --- |
| Para-brisas, vigia e vidros | PDF 30, 39; janelas laterais, molduras e vedação possuem implementação inicial. | Completar para-brisa e vigia, integração com cabine e acabamento; validar forma, recorte e exportação. Conferência visual da vedação no estudo do usuário continua pendente. |
| Portas e painéis | PDF 39, 119; loops de janela não equivalem a rede de juntas ou painéis extraídos. | Cortes de portas e separação física de painéis; distinguir junta visual, peça separada e abertura. Preservar recortes de vidro em portas, evitar faces duplicadas e finalizar bordas. Pivôs/articulação dependem de contrato posterior. |
| Caixas de roda e para-lamas | Inventário atual de arcos/fenders; refinos locais já registrados. | Refinar forma e junção com chapa, recorte, volume, borda e caixa interna. Conferir casos reais sem degraus, auto-interseções ou perda de autoria. Não tratar correções históricas como aprovação final. |
| Rodas dimensionais | README registra pneus de referência com raio fixo de 330 mm. | Parametrizar aro, largura e perfil reais; atualizar referências e persistência, escala e relação com entre-eixos/vãos. Não apresentar a referência atual como configuração real de pneus. |
| Rascunho guiado | Nova decisão; PDF 160 descreve referências e Sketch-to-Curve, sem comprovar reconstrução automática. | Quatro vistas, passos e tooltips, linhas obrigatórias/opcionais, validação para Avançar, conciliação dimensional entre vistas e geração 3D. Definir retorno ao rascunho e efeito em ajustes 3D. |
| Paintslots | PDF 176–177, 204; materiais separados existentes não comprovam slots no jogo. | Seleção de regiões, atribuição persistente, prévia, mapeamento versionado e preservação no FBX; verificar cada slot no importador e no jogo sem afetar regiões alheias. Requisitos internos do PDF continuam no inventário. |
| Exportação para o importador | FBX intermediário via Blender já existe; suporte externo a bodies em desenvolvimento. | Obter FBX aceito e combinar unidades, eixos, origem, nomes, hierarquia, materiais, UVs e partes. Registrar versão e resultado reproduzível; não exigir rig/morph/LOD sem verificar o contrato. |
| Núcleo e superfícies | PDF 208–210; protótipo e provas locais não aprovam integralmente F1/F4/F5. | Invariantes, regeneração, topologia, auto-interseções, tolerâncias e casos angulares/orgânicos. G2 medido, reconstrução completa e Design Flow entre painéis extraídos continuam pendentes. |
| Ferramentas preservadas | Inventário deste ROADMAP e PDF 209. | Composição livre de volumes, escultura regional, extremidades avançadas, spoilers, fillet de raio exato, análise de curvatura, variantes e Reference Studio completo continuam futuros; não são removidos pelo novo fluxo. |
| Habitáculo e produção | PDF 176–177, 209–210. | Habitáculo/fechamentos completos, UVs de produção, rig/morphs, famílias, LOD e pacote conforme contrato comprovado. A exportação estática atual não aprova F6. |
| Aceitação no Automation | PDF 204, 210; F2 adiado. | Demonstrar body selecionável, materiais/slots, fixtures, deformação quando exigida e veículo salvável na versão-alvo. O relato sobre fixtures/rodas do importador não aprova bodies. |
| Engenharia e continuidade | PDF 211–213; auditoria e documentação operacional incompletas. | Completar inventário de SDK/ambiente e contratos de geometria, integração, schema, UI e testes conforme necessidade. Suporte de plataforma e benchmarks exigem evidência; arquitetura avançada permanece F7. |

Sem novo prazo fechado. A prioridade é concluir a modelagem enquanto o amigo desenvolve
seu importador; o novo fluxo organiza a evolução posterior, sem bloquear essas correções.

### Evolução discutida em 2026-12-06 · refino local de continuidade

Valnez apontou amassados entre linhas e quinas na junção dos arcos dos para-choques
com as linhas longitudinais. O refino atual regulariza alças individuais e o
tratamento Integrada suaviza o perfil; compartilhar nós não acopla tangentes e
curvatura de todas as superfícies vizinhas. Evolução indicada: ampliar o refino
existente com seleção local de junções/faixas, intensidade e deslocamento limitado,
proteção de vincos e ajuste conjunto de linhas/arcos. Conferir tangência, variação
de curvatura e reflexos, além de topologia. Ainda não implementado; não declarar G2
global nem substituir essa operação por maior densidade de malha.
