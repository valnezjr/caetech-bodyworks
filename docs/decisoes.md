# Decisões

## 2026-11-30 · Camadas integradas do builder e `.caebody` V3

- Macro define arquitetura, posição do motor, limites da cabine e escalas de massa frontal, cabine e traseira. Escolher a arquitetura aplica um perfil longitudinal de teto (monovolume, hatchback, dois volumes e meio ou três volumes), ajusta os limites e inicia larguras; loops seguem editáveis em Meso. Os ombros são limitados para manter pelo menos 40 mm abaixo do teto. As massas continuam sendo campos sobre uma carroceria contínua, combinados com transições suaves, sem meshes separados.
- Meso mantém cada seção/loop com ID persistente. Inserção e duplicação produzem IDs novos; os controles micro são interpolados entre loops.
- Micro usa seis controles simétricos do perfil transversal. Cada controle persiste deslocamentos, tensão e estado de vinco; a tensão curva os segmentos da superfície e a alteração de pontos se propaga longitudinalmente pelo loft. As linhas centrais, borda do teto, cintura/ombro, lateral máxima, soleira e assoalho lateral são exibidas sobre a carroceria e podem ser ocultadas.
- `.caebody` V3 guarda layout e perfil micro. V1/V2 migram com massas padrão e controles neutros; V1 continua sem arcos de roda.
- Este marco cobre ferramentas iniciais de autoria. Não aprova F1, não introduz curvas livres 3D com graus de liberdade independentes dos loops, nem prova topologia de produção, auto-interseções ou compatibilidade com Automation.

## 2026-11-30 · Adoção da referência V0.16

- `~/Downloads/Caetech_Bodyworks_v0.16.pdf` passa a ser a fonte cumulativa do produto. A revisão final está nas páginas 194–213; requisitos funcionais anteriores continuam aprovados.
- A sequência vigente é F0 a F7, conforme páginas 208–209. O Geometry Lab existente é protótipo exploratório próximo de F3; não comprova os gates F1/F2.
- A V0.16 propõe X positivo para a frente, Y positivo para a esquerda, Z para cima e origem no centro do eixo dianteiro. O protótipo atual usa X longitudinal com frente em -X, Y para cima, Z lateral e origem centrada na carroceria.
- Não converter arquivos nem trocar a convenção neste estágio: a proposta exige prova no Geometry Lab e no SDK. Manter a divergência explícita e isolar sua resolução em decisão posterior com evidência.
- Float64 para cálculo, adapters separados, referências semânticas, grafo de dependências e tratamento de fronteiras são requisitos/propostas de engenharia ainda não presentes no protótipo.
- Valnez pediu continuidade do builder enquanto baixa o SDK. A auditoria de compatibilidade segue em paralelo e não bloqueia iterações experimentais de UI; nenhum export compatível será declarado sem a prova.
- Manter a janela desktop fechada durante esta etapa para deixar o terminal visível.

## 2026-11-30 · Edição visual direta no Geometry Lab 0.4

- Manipuladores na viewport ajustam teto, ombro, largura, largura superior e posição das seções, com limites existentes do modelo.
- Cada arraste é uma transação única do histórico; Escape restaura o início. Setas fazem ajustes de 10 mm e Shift + setas de 1 mm.
- Os campos numéricos continuam como edição precisa e a edição visual pode ser desligada para navegar sem manipuladores.
- Valnez confirmou o funcionamento dos manipuladores. Os rótulos agora mostram valor e unidade; setas repetidas acumulam em uma única transação.

## 2026-11-30 · Duplicação de seções no Geometry Lab 0.5

- Duplicar preserva o perfil selecionado e cria uma seção com ID próprio no intervalo adjacente, em posição intermediária.
- A duplicação aceita seções de extremidade e respeita o espaçamento mínimo e o limite de 40 seções.

## 2026-11-30 · Ponte Blender no Geometry Lab 0.3

Fonte: Valnez confirmou que a preview 0.2 funcionou e autorizou continuar nesta conversa.

- Exportação desktop por pacote: GLB, FBX, `.caebody`, manifesto, relatório e log. Geração em subpasta nova, sem sobrescrever mods.
- Seleção e detecção do Blender são preferências da máquina. A interface não recebe acesso a shell nem a caminhos arbitrários de escrita.
- Processo com argumentos explícitos, cancelamento, timeout e limpeza de saídas parciais. O encerramento do app aguarda a limpeza de uma conversão em andamento.
- FBX estático intermediário com frente -Y e Z vertical. Reimportação no Blender verifica triângulos, posições, UVs, materiais e origem; não implementa o contrato SDK.
- Blender oficial portátil 4.5.17 LTS baixado de `download.blender.org`, hash SHA-256 `b7d09d1aa7c346fed1e56390e815dbf1589d47324734fbad9e2007fe75ca0b8d`, extraído em `~/.local/opt/` e testado. Não foi alterado o gerenciador de pacotes do sistema.
- Automation instalado na biblioteca Steam local, app 293760, build 25030173. Nenhuma instalação do Workshop Tool/SDK foi encontrada nas bibliotecas e pastas examinadas. O usuário foi consultado sobre outra instalação; não foi instalado SDK.

Prova real: GLB → Blender → FBX → Blender preservou 9.308 triângulos, atribuições de
materiais, canal UV existente e origem. Erro máximo de posição: 2,1490760104825313e-7 m;
erro UV: zero. Exemplo em `output/3d/Estudo 01-Bodyworks-261306fb/`.
Testes de processo verificaram logs, erro de saída, timeout, cancelamento e remoção
de arquivos após falha. Interface e fluxo nativo foram testados; capturas revisadas.

Referência de integração consultada: [Car Body Mods](https://wiki.automationgame.com/index.php?title=Car_Body_Mods)
descreve Skeletal Mesh, materiais próprios, frente -Y, Z vertical, pesos de skin e unwrap
pelt nos primeiros dois canais UV. A saída atual ainda não implementa esses requisitos.
[Modding](https://wiki.automationgame.com/index.php?title=Modding) descreve o Workshop Tool,
UE4 4.27 e cooking. Confirmar tudo na versão-alvo do SDK antes de promover o exportador.

## 2026-11-30 · Arcos de roda no Geometry Lab 0.2

Fonte: continuidade autorizada pelo Valnez nesta conversa e fase zero do PDF V0.8.

- Gerador dedicado de caixas de roda; sem motor de booleanas genérico. Estações amostradas no contorno circular e junto às seções do loft, com pernas verticais até a base.
- Recorte lateral com retorno interno e parede até o piso central. As quatro caixas compartilham raio e profundidade e acompanham os eixos em `±entre-eixos/2`.
- Vértices colapsados são soldados; as junções entre estações coplanares recebem subdivisão das arestas colineares. Faces degeneradas não são emitidas.
- `.caebody` V2 inclui `wheelArches`. Leitura de V1 migra sem recortar a carroceria; a gravação seguinte usa V2. A abertura não modifica o arquivo original.
- Arcos incompatíveis com balanços, altura ou região central são suspensos com aviso. A autoria continua disponível e o GLB fica bloqueado até correção ou desativação.
- A viewport recebe os buffers já calculados pelo workspace e evita gerar malha novamente ao trocar seleção ou material.
- Iluminação reduzida para melhorar a leitura dos volumes. Rodas de referência seguem a largura local nas posições dos eixos.
- Retornos e paredes das caixas usam o material `Wheelwell` escuro na prévia e no GLB. Triângulos são agrupados em duas regiões de material na renderização/exportação; o contrato de materiais do SDK continua pendente.

Verificação: testes de fechamento, orientação, simetria e recuo efetivo das paredes;
matriz de raio/profundidade/resolução; regeneração após alteração de entre-eixos;
migração de arquivos antigos; fluxo de controles, alerta e bloqueio de exportação;
GLB no Chromium e no Electron. Compatibilidade com Automation e correspondência de
vértices para morphs continuam pendentes.

## 2026-11-30 · Primeiro laboratório desktop

Fonte: autorização do Valnez para iniciar o desenvolvimento nesta conversa e PDF V0.8.

- Repositório próprio em `~/Projetos/caetech-bodyworks`; sem esforço em `.scratch/`.
- Electron, React, TypeScript, Vite e Three.js para a fase zero. A escolha será reavaliada após medições e testes de plataforma.
- Núcleo independente do renderer e do shell. Não introduzir Workers ou motores geométricos externos antes de demonstrar necessidade.
- `.caebody` é JSON versionado com unidades e eixos explícitos. Não salva uma malha como fonte de autoria.
- GLB é a primeira saída inspecionável. Não equivale ao contrato de importação do Automation.
- Histórico limitado a 80 operações; um arraste corresponde a uma operação. Recuperação local mantém uma cópia anterior válida.
- Reaproveitamento do CCC limitado aos padrões de UX. A inspeção inicial identificou o código em `ps-tech-toolkit/builder/`, organizado em scripts globais e interface React que adapta DOM e estado externos. Não há shared core extraído nesta entrega; não foi realizada auditoria completa do CCC.
- Componentes e tokens do Mothership DS 2.0.0 consumidos por snapshot local versionado. Sem alterar os outros repositórios.
- Contrato SDK, arcos, vidros, rigging, morphs, FBX e SSAP continuam pendentes. Não afirmar que o protótipo gera um body utilizável no jogo.

Validação realizada: tipos, build, geometria/serialização/histórico, escrita em arquivos com
acentos e espaços, fluxo de UI no Chromium e fluxo nativo no Electron. Capturas revistas
em 1480×940 e 1024×768 e na janela do Electron. Não houve validação no Automation ou Windows.

## Character Lines e semântica da cintura

Beltline volta a usar a borda inferior da transição do greenhouse (controle `shoulder` legado); Shoulder line usa o controle independente `widest` abaixo da cintura. O greenhouse ainda é uma região do loft, sem vidros/pilares separados. Character Lines são entidades independentes persistidas no V3, com ID, pontos longitudinais, relevo assinado, largura de influência e continuidade. A deformação lateral simétrica atua na malha derivada, com atenuação nas extremidades. A resolução transversal foi ampliada para representar relevos. Arquivos anteriores recebem uma lista vazia, preservando sua forma. Ainda faltam análise de auto-interseções e delimitação de regiões para evitar efeitos nas caixas de roda.

## Bézier, densidade e seleção conjunta

Perfis transversais, linhas estruturais e Character Lines compartilham o editor Bézier cúbico. Os controles guardam deslocamentos sobre a forma-base, preservando os parâmetros Macro/Meso e arquivos sem curvas. O slider tem níveis 0–2: subdivisão exata por De Casteljau ao aumentar e simplificação aproximada ao reduzir. Há no máximo 25 controles de perfil (incluindo extremidades compartilhadas) e 21 por linha longitudinal. Shift seleciona pontos e o arraste move a seleção num único gesto de histórico; alças de entrada/saída são independentes. A curva pode ser ampliada dentro do app. O centro transversal permanece no plano de simetria. A autoria Bézier ainda é exposta em Micro; a mesma matemática poderá servir às ferramentas de envelopes Macro e transições Meso, sem declarar essas interfaces implementadas.

## Macro/Meso Bézier e modificadores temporários

- Macro expõe envelopes de altura e largura por volume; campos se combinam sobre a superfície contínua e preservam os refinamentos subsequentes.
- Meso expõe transições longitudinais de altura, largura e ombro, sem substituir IDs e controles dos loops.
- O mesmo editor serve às três camadas. Alças alinhadas são o modo inicial; o usuário também pode escolher independentes. Alt durante o gesto libera a alça oposta; Shift restringe ao eixo predominante; Ctrl/Command durante arraste de ponto isola o ponto primário da seleção; Ctrl/Command+clique em alça retrai aquele controle; Escape restaura a curva inicial. A liberação da tecla volta ao comportamento anterior, inclusive sem novo movimento do mouse.
- Convenções consultadas: Adobe Illustrator (Alt/Option para conversão/separação de alças) em https://helpx.adobe.com/illustrator/desktop/get-started/preferences-and-settings/default-keyboard-shortcuts-for-illustrator.html ; referência de nós Inkscape em https://gitlab.com/inkscape/inkscape-docs/documentation/blob/master/keys/keys.xml ; tipos de alças Blender em https://docs.blender.org/manual/en/4.1/modeling/curves/structure.html . A combinação do Bodyworks é própria e está indicada no editor; não é uma cópia integral de um desses aplicativos.
- Contrato incremental V3: `layout.volumeBezier` guarda envelopes Macro; `transitionBezier` guarda curvas Meso. Arquivos sem esses campos mantêm o comportamento anterior. Nenhuma mudança de eixos ou origem.

## Geometry Lab 0.7 · autoria diretamente no canvas

- O canvas passa a hospedar os pontos, linhas e alças de todas as camadas. Macro edita envelopes de massa; Meso edita transições longitudinais; Micro edita perfis, linhas estruturais e Character Lines. Os gráficos laterais saem do fluxo ativo; o inspetor mantém navegação, parâmetros e densidade.
- `src/core/canvas-edit.ts` descreve a autoria e traduz deltas em milímetros para os parâmetros da camada. A projeção/raycast fica em `src/ui/scene.ts`; `CanvasOverlay` apresenta seleção, linha, alças e gizmo. A avaliação das guias usa a superfície derivada; a deformação de Character Lines é compartilhada com a malha.
- Seleção por clique/Shift, seleção de linha inteira e arraste conjunto. O gizmo oferece somente os eixos aplicáveis. O mouse é projetado num plano de edição ou num eixo; a órbita fica suspensa durante o gesto. Escape/pointercancel/saída de foco restaura a transação. Eventos de movimento são agrupados por frame e o último delta é aplicado ao soltar.
- Bézier é habilitada por checkbox ou duplo clique no ponto. É possível mostrar alças do ponto primário ou de toda a linha. Alças retraídas recebem um marcador deslocado para poderem ser recriadas por arraste.
- Os campos opcionais `incomingU`/`outgoingU` dos nós guardam a extensão longitudinal das alças. Avaliação inverte a coordenada paramétrica monotônica; subdivisão usa De Casteljau também nesse eixo. Arquivos sem esses campos usam os terços do intervalo, mantendo a forma anterior. Pontos não cruzam seus vizinhos nem trocam a ordem longitudinal do body.
- Continua sendo um editor de loft com simetria; não implementa curvas 3D arbitrárias com retorno longitudinal. As guias estruturais representam a superfície de autoria, inclusive onde os recortes de roda removem trechos da malha final.

## Fechamentos derivados das linhas estruturais

Por prioridade explícita do Valnez, os novos estudos fecham frente/traseira com faixas
entre arcos transversais simétricos. O campo opcional V3 `endCaps` persiste somente avanços
por linha e extremidade; a malha é derivada, com costuras compartilhadas e retorno até o
piso. Arquivos sem o campo mantêm as tampas planas. Os avanços adicionam comprimento às
seções extremas, sem alterar a convenção de coordenadas ou reposicionar os eixos.
As curvas são arcos parabólicos de avanço ajustável, sem promessa de continuidade tangente
automática com as laterais ou de ausência geral de auto-interseções após edições extremas.

## Loops estruturais editáveis · substitui os controles separados de arco

O pedido corrigido do Valnez define as design lines laterais como loops de autoria:
lateral, fechamento traseiro, contraparte lateral e fechamento frontal. `endBezier`
complementa os dados V3, sem reinterpretar os avanços anteriores ou alterar eixos. Os
controles de avanço separados saem da interface; pontos/alças do loop deformam a mesma
superfície derivada. Junções são compartilhadas em posição e a edição continua simétrica.
Não se promete continuidade tangente automática entre os trechos na junção.

## Avaliação física das curvas e próxima organização de produto

Nas linhas estruturais, perfis e arcos, a edição das alças passa a avaliar o trecho final
pelos controles físicos; basis=physical e correções axiais opcionais preservam o formato
V3 e permitem subdivisão exata. Sem a marca, a leitura permanece aditiva até a reedição.
Isso resolve a discrepância entre alças colineares e curvatura residual da base.

A próxima organização das três camadas segue a revisão aprovada V0.10 do documento
cumulativo V0.16 (página PDF 115): Macro/Architecture & Proportions, Meso/Surface & Character,
Micro/Detailing & Finishing. Essa divisão substitui a classificação inicial baseada em
volumes/loops/curvas. Tratamento da transição é um atributo de superfície, verificado
geometricamente; G2 permanece uma meta sujeita a prova. SDK continua adiado.

## 0.8 · organização preserva ferramentas e separa tratamento do refino local

Ferramentas existentes foram reagrupadas por intenção de modelagem, preservando seus
parâmetros e comandos. A árvore e os controles de autoria/exportação permanecem
compartilhados. Capacidades futuras ganham destino no inventário, sem exclusão de escopo.

surfaceTreatments é um override opcional por linha. Ele compõe a geometria sobre a mesma
autoria e pode ser removido sem apagar tensão, vincos ou deslocamentos locais. A opção
Integrada começa com continuidade transversal por Hermite quíntica; G2 global continua
sujeita a prova. Não se reutiliza o rótulo raio para a largura de influência desse modelo.

## Silhueta como autoria do perfil superior

Editar um ponto da Silhouette ativa a avaliação física já usada pelas alças. Os controles
definem o trecho final, em vez de somar a curvatura do preset entre eles. Abertura de
arquivos sem edição mantém a interpretação anterior; a ativação faz parte do histórico.
A correção física longitudinal e vertical acompanha a borda do teto conforme a influência
transversal existente. A cintura e as linhas inferiores permanecem independentes, com
proteção contra cruzamentos. Não é ainda um desenho livre do contorno inferior completo.

## Overhangs independentes

Overhang mede do eixo até o plano da seção extrema; os avanços dos fechamentos continuam
adicionais. O dianteiro é opcional no V3 (frontOverhang); o traseiro é derivado de
comprimento − entre-eixos − dianteiro. Ausência preserva a distribuição simétrica antiga.
A origem continua no centro da carroceria: os eixos podem ficar deslocados desse centro.
Viewport e gerador dos recortes usam a mesma função de posição dos eixos.

Editar um overhang mantém entre-eixos e o oposto, recalculando o comprimento. Os controles
normalizados das seções/curvas são preservados, redistribuindo o perfil proporcionalmente;
não é deslocamento rígido apenas da última seção. Comprimento e Entre-eixos preservam a
proporção dos overhangs quando possível, limitada a 300 mm por lado. Limites globais de
comprimento continuam 2500–6500 mm. Overhang curto pode suspender arcos e exportação,
com o aviso existente; não se reduz o raio silenciosamente.

## Bases iniciais e junções livres das extremidades

As bases combinam tipologia e linguagem de época: hatch contemporâneo, SUV contemporâneo,
sedã contemporâneo e hatch clássico. Fornecem proporções, overhangs, seções para nariz,
capô e coluna A, cabine e traseira. O projeto recebe autoria comum, sem ID de preset,
faixas por estilo ou reaplicação automática. Escolher na lista não modifica a autoria;
Iniciar com esta base abre outro estudo pelo mesmo fluxo de confirmação de Novo.

Os encontros das linhas laterais com frente/traseira passam a aceitar deslocamento em X,
além de Y/Z. Usa-se o campo axial já suportado nas curvas físicas V3, sem mover os eixos
nem reinterpretar overhangs. As pontas continuam unidas aos arcos e ao lado espelhado.
Isso é ajuste local da forma; o comprimento entre planos-base e os overhangs continuam
independentes. A proteção verifica inversão longitudinal amostrada, mantendo as demais
proteções locais. Não declara ausência geral de auto-interseção.

Os recortes interpolam X ao encontrar uma altura no perfil. A costura de junções T agora
aceita segmentos inclinados em X, pois a antiga hipótese de estações coplanares não vale
para essas edições. A malha continua usando os mesmos geradores e referências de eixos.

O perfil superior das extremidades acompanha o arco da Greenhouse calculado com
as junções finais em XYZ. A diferença para o perfil anterior é distribuída na mesma
faixa de influência de 12% já usada pelo fechamento, sem alterar a autoria salva.
Usar o arco anterior aos deslocamentos físicos produzia uma dobra entre a última
faixa do teto/capô e a primeira faixa da tampa, mesmo com topologia fechada.

## Caixas de roda e fenders por eixo · 2026-12-02

A autoria opcional `wheelArches.axles.front/rear` do V3 separa recorte, musculatura
e borda. Ausência mantém os parâmetros circulares legados e sua forma; selecionar
um eixo não modifica o projeto. Copiar cria valores independentes. Lados permanecem
espelhados nesta etapa. Desativar preserva a autoria para reativação.

O recorte continua no gerador existente de estações e perfis, com pernas verticais
e retorno interno. Pontos ordenados em X evitam cruzamentos do contorno; trechos
retos e interpolação cúbica monotônica oferecem cantos e suavização. Não são ainda
curvas livres com retorno em X ou alças Bézier explícitas. Contornos circulares
continuam analíticos; os outros incluem seus nós na tesselação. Recortes fora dos
balanços, sobrepostos, altos demais ou profundos demais suspendem a exportação.

A crista usa largura, altura e forma próprias; o campo lateral se combina com as
Character Lines no deformador existente. Seções locais interpolam projeção e
influência. A borda usa distância ao recorte e às pernas, com projeção própria.
São deformações da mesma malha, inclusive nos modos sobreposto e flutuante;
não geram painéis independentes nem juntas físicas. Sem solver/booleanas novos.

Permanecem futuros: curvas livres de crista/influência no canvas, alças do recorte,
raios de canto exatos, espelhamento opcional, acabamento por segmento, Panel Seam
e análise de folga da roda. Não se declara G2 nem ausência geral de auto-interseção.

## Refino da transição dos fenders · 2026-12-02

O campo de relevo passa a terminar com valor, primeira e segunda derivadas nulas
no limite de influência. Os perfis marcados/sobrepostos usam platôs com passagem
polinomial suave, substituindo potências fracionárias que endureciam o término.
`fender.softness` é opcional, de 0 a 1; ausência usa 0,75. Controla a distribuição
do relevo e a suavização dos encontros das formas poligonais. As seções locais
usam Hermite monotônica, sem saltos de tangente nem valores além dos controles.
Isso descreve o campo de deformação, sem afirmar continuidade G2 da carroceria.

Antes da deformação, o refino local divide arestas cujo desvio de relevo no ponto
médio supera 0,35 mm, para arestas maiores que 12 mm. Ambas as faces compartilham
a divisão, preservando fechamento e regiões de material. É uma passada de refino
da malha derivada; não é tolerância garantida nem altera a autoria salva.

O painel separa Abertura, Volume e Borda. Volume abre primeiro, com três pontos de
partida e controles principais de projeção, influência e suavidade. Formas, perfis,
posicionamento e pontos continuam acessíveis em grupos recolhidos. O esquema
lateral mostra as referências de abertura/crista/transição; não é análise de folga.
Os parâmetros antigos são preservados; a superfície derivada recebe o novo refino.

## Alças em dois planos e interação responsiva · 2026-12-02

Os pares são projeções das mesmas duas tangentes espaciais, sem quatro controles
independentes nem outra representação salva. Laterais usam XY/XZ, extremidades
YZ/XZ e perfis YZ/XY; curvas de largura mantêm XZ e a silhueta central preserva a
simetria. O gesto padrão fixa a componente perpendicular ao plano escolhido.
O gizmo de eixo é uma escolha explícita; o modo Livre usa o plano da câmera.
Planos vistos de perfil recebem orientação visível, sem troca silenciosa de plano.

O parâmetro das alças continua ordenado no segmento; a componente axial existente
guarda o restante do alvo físico quando esse intervalo é alcançado. O limite do
braço passa a `max(300 mm, 1,75 × distância ao vizinho + 80 mm)`, mantendo as
proteções amostradas de forma. Pontos de perfil aceitam X e sincronizam o nó de
fronteira com o perfil vizinho. Ausência de uma curva na interpolação também zera
sua componente axial. O fechamento interpola as três coordenadas de suas bordas.

A malha e sua validação rodam em Worker local, com um cálculo em andamento e só
o estado mais recente aguardando. A prévia apresenta resultados concluídos e
indica atualização pendente; exportar exige a malha atual. Há fallback síncrono
se o ambiente não oferecer Worker. O funcionamento em Worker foi verificado no
Electron com arquivos locais, sem acesso remoto.

Amostras mundiais da curva ativa não são recalculadas ao orbitar; só se reprojetam
na câmera. Um cache limitado à operação reaproveita amostras de seção e deltas
físicos, sem persistir resultados em projetos mutáveis. Guias ocultas deixam de
ser geradas; seleção/visualização reutiliza objetos, e o arraste usa menos amostras
até o gesto terminar. A seção selecionada usa linha de espessura em pixels e
pontos de destaque. Macro → Seções deixa de mostrar a transição Meso como alvo.


## 2026-12-03 · Ombro acima do capô e leitura dos controles

A ordem decrescente de altura das linhas superiores deixa de ser uma restrição:
Shoulder line pode subir acima do capô. Proteções locais conservam piso, largura,
vão inferior e progressão longitudinal; segmentos não adjacentes do perfil
transversal amostrado são verificados contra cruzamento. A verificação é local e
amostrada, sem promessa de ausência global de auto-interseções ou gate de produção.
O formato dos arquivos e os parâmetros de seção permanecem iguais; a mudança é
na liberdade da edição de linhas e perfis.

O fechamento passa a oferecer também XY para que a junção lateral exponha suas
duas alças nesse plano. Preserva-se o plano pelo nome quando muda o caminho ativo.
Caixas de roda começam na abertura, com ícones de etapa e indicação visual do eixo;
volume e borda preservam seus controles. Ajustes globais indicam os dois eixos.


## 2026-12-03 · Hooks de entrada e saída nos dois planos

Correção do entendimento do pedido do Valnez: os dois eixos de edição são
mantidos, com seus hooks opostos simultâneos. Cada âncora interna ou junção
mostra entrada e saída, com um hook verde e um roxo para cada tangente.
Junções reúnem os trechos conectados sem duplicar controles. Extremidades
abertas só exibem a tangente existente. Não há seletor Entrada/Saída; ambos
os lados são editados diretamente. Setas e autoria Bézier são preservadas.


## 2026-12-03 · Regularidade das Character Lines

O relevo anterior usava potência da distância absoluta, criando cúspide na crista,
trajetória linear por trechos e queda longitudinal linear. A malha recebia o campo
sem refinamento específico. A correção usa trajetória Hermite monotônica, perfil
compacto `(1-d²)^(3*(1+continuidade))` e envelopes quinticos nos términos e no centro.
O refinador compartilhado aceita um campo de deslocamento e subdivide as arestas
conforme seu erro, em três passes locais antes da deformação. UVs e regiões são
interpolados/preservados; a autoria não é regravada nem há alteração de schema.
Isso modifica a aparência derivada das linhas existentes, mantendo profundidade,
influência e controles. Não comprova ausência global de auto-interseção, continuidade
G2 da carroceria completa nem qualidade de combinações extremas de linhas.


## 2026-12-03 · Fender abaixo do ombro e retorno interno

Fender e acabamento da borda não devem modificar a superfície no ombro/acima dele.
O campo usa a altura da Shoulder Line derivada da seção com autoria atual, com
atenuação quintica nos 80 mm inferiores. O deslocamento no retorno é interpolado
linearmente entre borda externa e fundo fixo da caixa; o campo radial anterior
inflava também o interior. Isso não modela espessura de chapa nem flange industrial.
O recorte continua independente: não achatar silenciosamente sua forma nem bloquear
modelos antigos. Se cruzar o ombro, mostrar aviso no painel e a referência no diagrama.
Crista/influência são parâmetros solicitados; a aplicação efetiva respeita o ombro.
A prova geométrica cobre limite após editar o ombro, retorno linear e fundo fixo;
fluxos existentes verificam fechamento, persistência, histórico e exportação GLB.


## 2026-12-03 · Planos Bézier e nomenclatura do ombro

XY e XZ são projeções da mesma tangente 3D, com X compartilhado. A vista superior
passa a usar X horizontal e Z vertical na tela, coerente com X horizontal/Y vertical
na lateral. A descrição do plano explicita o eixo fixo; não há mudança de autoria.
O limite do fender usa `widest`, apresentado como Shoulder Line. O campo histórico
`shoulder` corresponde à Beltline/base do greenhouse; não renomear o schema nesta correção.


## 2026-12-03 · Caixa com forma própria, independente das linhas laterais

Valnez esclareceu que a independência abrange a borda e a chapa externa do para-lama,
não apenas seu retorno interno. O derivado da caixa usa uma referência local com
as proporções macro e linhas superiores preservadas, sem deslocamentos das linhas
laterais nem suas curvas de perfil. A autoria lateral permanece intacta e editável;
a mistura geométrica é aplicada ao gerar a superfície recortada, com faixa protegida
e retorno quintico de 140 mm fora dela. Relevos de Character Lines também se anulam
nessa faixa, incluindo todo o painel externo da abertura; controles próprios do fender
e da borda são aplicados depois. Isso altera a aparência derivada de estudos existentes,
sem modificar o arquivo nem criar um schema. Ainda não são peças de chapa separadas.
O recorte encontra a altura na curva original e reaproveita seu trecho restante,
em vez de recalcular um perfil entre pontos truncados. O piso acompanha o fechamento
inferior e a costura reavalia faces colineares antes de resolver junções T.
Testes geométricos e fluxos de GLB não substituem inspeção do estudo atual pelo Valnez.

A malha final reúne vértices com coordenadas Float32 idênticas e remove faces que
colapsam pela união. O sedã salvo reproduziu vértices diferentes na autoria derivada
que se tornavam iguais ao armazenar a malha, deixando faces sem área. A união ocorre
após as deformações para preservar os cálculos e costuras intermediários; não se
antecipa a quantização dos pontos usados para encontrar as interseções do recorte.


## 2026-12-03 · Retirada da referência neutra após regressão visual

A imagem do Valnez invalidou a mistura estrutural descrita acima: ela substituía
áreas do modelo por uma referência sem os seus controles, criando degraus na
carroceria. Essa mistura foi retirada. O recorte usa novamente a superfície
editada; a independência estrutural do para-lama permanece não resolvida.
O campo escalar de Character Lines continua limitado na faixa da abertura.
Não alterar a autoria para compensar esse defeito de geração. A prova de malha
fechada não mede qualidade visual e não aprova essa arquitetura de superfícies.


## 2026-12-03 · Alargador sobreposto como objeto separado

Após a proposta do Valnez, adotada construção explícita `fender.construction=separate`.
A propriedade é opcional no V3; ausente mantém o comportamento legado, sem migrar
formas existentes. Cada eixo ativado gera duas cascas fechadas e simétricas de 3 mm,
com perfil próprio do alargador e borda. A referência macro serve apenas para montar
a peça; um deslocamento lateral uniforme compensa a largura de encaixe. As curvas
locais do body não viram deformações no perfil da peça. O body não recebe esse campo
nem vértices substituídos; seus buffers são preservados ao ajustar o alargador.
As peças usam a abertura como contorno interno e os parâmetros do fender como faixa
externa. Montagem sobreposta pode exigir ajuste de proporções/projeção no estudo;
não equivale a união integrada, superfície G2 ou garantia de ausência de interseção.
`MeshData.parts` transporta os objetos ao worker e à viewport. GLB exporta objetos
nomeados separados; Blender desfaz o parentesco preservando matrizes mundiais,
converte e verifica contagens, materiais, UVs e nomes antes/depois do FBX.
Novas peças não passam pelo campo de deformação da carroceria. A opção fica em
Meso → Arcos de roda → Volume; o modo legado continua disponível explicitamente.


## 2026-12-03 · Faixa de assentamento sobre os triângulos reais do body

O afastamento uniforme da peça deixava frestas na chapa, demonstradas pelo Valnez.
O núcleo do alargador continua independente até 60% da largura. Nos 40% externos,
a posição converge por envelope quintico para projeção lateral sobre os triângulos
já deformados/renderizados do body. Isso acompanha curvas de perfil, deslocamentos
longitudinais e Character Lines somente na faixa necessária para assentar a peça.
A borda externa fica 0,5 mm para fora e a face posterior 2,5 mm para dentro da chapa.
Há sobreposição intencional na montagem, sem solda/boolean e sem alterar o body.
O projetor usa índice espacial XY, escolhe a superfície externa em Z e procura a
borda real mais próxima quando a amostra fica fora da projeção. A peça segue fechada,
com controles próprios. Não se declara continuidade de curvatura ou união integrada.


## 2026-12-03 · Presets separados e núcleo estável

Os botões de base do fender não podem manter acidentalmente a construção legada.
Suave/Esportivo/Box agora selecionam `separate` ao serem aplicados; abrir arquivos
antigos permanece sem migração implícita. Núcleo usa uma referência lateral única
por eixo, sem interpolar para uma largura consultada fora do teto. Essa interpolação
introduzia descontinuidades nos presets mais largos. Perfil, projeção e seções locais
continuam atuando na peça. Sua faixa de apoio respeita a lateral e a presença real
de triângulos; larguras sem apoio são reduzidas antes de gerar a malha, em vez de
arrastar amostras dispersas para o teto. Isso limita a faixa efetiva de assentamento,
sem modificar os parâmetros salvos nem a superfície do Body.


## 2026-12-03 · Curvas de refino do alargador

O V3 recebe propriedades opcionais de fender: `contourBezier` (deslocamentos XY
na vista lateral), `profileBezier` (percentual de volume no perfil transversal),
`preserveRim` e `joinStart`. Cada FenderSection pode ter seu próprio `profileBezier`;
sem ele usa o global, e sem global usa o perfil paramétrico existente. Perfis locais
interpolam suavemente entre seções. Não há vínculos entre eixos ao copiar.
A borda da roda é preservada por padrão (valor inicial 100%); o encaixe termina em
zero de volume próprio, mantendo assentamento real. Destravar a borda é explícito.
Controles de perfil ficam entre 0–135%; contorno aceita deslocamentos de até 120 mm.
A geometria aplica deslocamentos ao contorno externo, com proteção radial e limite
da chapa; não muda o recorte nem substitui vértices do body. A malha radial tem
24 subdivisões para representar curvas. Não constitui prova geral de auto-interseção.
O editor 2D usa pontos/alças, com ampliação e eixos explícitos. Seções locais podem
restaurar herança; presets reiniciam curvas, preservando a reversibilidade pelo histórico.


## 2026-12-03 · Ordem das curvas superiores no fechamento

Uma reprodução de pinçamento permitia à Beltline frontal atravessar a Greenhouse
no centro da tampa: `editCanvasPoints` aceitava +250 mm e a penalidade continuava
zero. A comparação de altura existente só cobria Rocker/Assoalho. A proteção passa
a todas as faixas adjacentes do fechamento, com folga de 8 mm nas superiores e
20 mm nas inferiores. A grade inclui 33 amostras mais nós e meios de cada trecho.
Isso limita a edição antes de inverter a faixa e não reescreve a autoria existente.
A restrição vale apenas para fechamentos; a Shoulder Line elevada na lateral
continua permitida. Não prova ausência geral de auto-interseções nem identifica
retroativamente o gesto que gerou a imagem enviada pelo Valnez.
## 2026-12-03 · Vidros laterais como regiões integradas

A primeira janela usa a superfície existente entre Greenhouse e Beltline, com
alternativa explícita Beltline → Shoulder. Não duplica a cabine. Uma partição
conforme de triângulos em UV separa vidro, moldura e colunas, preservando as faces
de caixa de roda e o restante do body. Colunas são regiões preservadas da chapa;
vidro ocupa sua própria região sem camada opaca atrás. Mantém a autoria paramétrica
e permite desfazer, desativar e exportar sem um booleano destrutivo.

Seguindo a V0.16, materiais de prévia e identificação semântica ficam separados
do contrato de destino: Windows, Window_Trim e Window_Pillar são candidatos,
targetSlotId é nulo e sdkValidated é falso. Esta etapa não valida Automation,
espessura industrial, interior, articulação ou desenho livre de loops.
## 2026-12-03 · Contornos de vidro e relações de linhas

Contornos persistem como deslocamentos de quatro pontos por janela na faixa
paramétrica; a edição é simétrica e restringe convexidade, margens e coluna B.
O assentamento preserva a conexão topológica: vidro recebe plano próprio misturado
à superfície por planificação e recuo, enquanto a moldura conecta sua borda à chapa.
Vértices são selecionados pelas regiões de faces, evitando que a costura UV do teto
receba a projeção. A UV de subdivisão passa a interpolar a costura pelo caminho curto.

A silhueta longitudinal permanece autora do teto, com dois meridianos derivados
dos fechamentos existentes. Seus deslocamentos afetam a superfície e os centros
dos arcos transversais; as junções não ganham vértices independentes sobrepostos.
O controle de integração interpola entre arcos sem mudar as curvas de fronteira.
Isso melhora a distribuição sem declarar G1/G2 global nem substituir uma análise
de curvatura. O Surface Flow da V0.16 p.126 começa por relações acíclicas entre
Character Lines; não é a implementação completa de Design Flow entre componentes.

Geometria de exportação migra para worker para manter feedback de processamento.
Os dados de autoria e o resultado continuam separados, e a malha anterior fica
visível durante o recálculo. SDK/Automation permanecem sem validação.
## 2026-12-03 · Loops de janela e fronteiras de acabamento

Substituído o diagrama de pontos por autoria de loops Bézier no CanvasOverlay.
Os dados novos guardam contornos normalizados na faixa da cabine; os deslocamentos
antigos continuam como base quando não há loop. O lado editado segue a câmera e
uma única autoria produz os dois lados. Parâmetros da geração ficam secundários.

Não deformar a triangulação estreita do plástico para obter o assentamento. O recorte
local produz bordas compatíveis; soldar coincidências antes da extração dos loops
e remontar a moldura entre seus contornos. Para permitir concavidade sem recortes
globais, a partição de material usa decomposição local de polígonos simples e
propagação de pontos das arestas originais às faces vizinhas.

Separar a topologia de produção dos vértices necessários ao shading. O MeshData
continua com bordas compartilhadas; bufferGeometry separa famílias de normais para
vidro, moldura e chapa, mantendo pintura e colunas na mesma família. Planos de vidro
carregam normais analíticas derivadas, usadas também no GLB. Assim o material não
herda a transição do plástico e as pequenas faces não ondulam um vidro plano.
## 2026-12-03 · Ajuste automático como autoria inicial de janelas

O automatismo cria loops editáveis, sem introduzir um segundo sistema permanente de
restrições ou uma geometria paralela. Amostrar a cabine entre Greenhouse e Beltline
para localizar a altura útil e posicionar os pilares, arredondar cantos em escala
física e preparar o acabamento. Ajustar automaticamente é uma ação explícita,
reversível por histórico; não sobrescreve retoques ao mover outras linhas do body.

Preservar materiais e a preferência por uma/duas janelas; cabines sem espaço útil
para duas recebem um vidro por lado. Campos de dimensão são secundários ao loop.
O resultado não é um modelo físico de caixilho ou uma validação no Automation.
## 2026-12-03 · Refino explícito das curvas e dos espaçamentos

Refinar carroceria atua na autoria/interpolação, com marcador versionado persistido.
Substituir interpolação linear de ajustes por Hermite monotônica ponderada; regularizar
alças nos nós existentes e no espaço físico quando aplicável. Conservar vincos, seções,
dimensões e configurações de rodas, mantendo o resultado como projeto editável.
Perfis incompatíveis em parametrização conservam o caminho de mistura anterior.

Para tratar a variação observada na janela, regularizar a coluna B pela largura normal
à sua linha central na projeção lateral e calcular molduras em milímetros na mesma
projeção. Usar a inversa da parametrização para voltar à superfície. Isso não promete
largura aparente constante sob perspectiva nem tolerância industrial de caixilho.

Executar em worker e validar fechamento, degeneração e proteção de forma antes de
aplicar uma etapa de histórico. Tentar correção conservadora quando a integral falha.
Não aplicar resultados de um estudo que foi alterado durante o processamento.
Não usar suavização de vértices indiscriminada como substituto da autoria de linhas.

## 2026-12-03 · Perfil da vedação sobre a moldura existente

Complemento: tentar amostragem fina também sem Refinar, mantendo a amostragem
original quando as duas estratégias de recorte fino falham na validação. A precisão
do contorno não deve obrigar a aceitar faces degeneradas ou bordas abertas.

Arredondar a borracha subdividindo os triângulos existentes por profundidade entre
chapa e vidro. Preservar a projeção de cada triângulo evita inversões nos cantos
côncavos. Interpolar a profundidade por Hermite com normais das superfícies vizinhas
e coroa discreta de 0,6–1,5 mm; soldar coincidências até 0,001 mm.
Manter os vértices originais, o desenho editável e os materiais escolhidos; tornar
a vedação fosca e não metálica. É acabamento visual integrado, sem promessa de
perfil industrial ou compatibilidade validada com Automation.


## 2026-12-05 · Fluxo Rascunho → Modelagem → Finalização

Decisões do Valnez nesta conversa. Complementam o PDF cumulativo V0.16; alteram
explicitamente a organização de workspaces Design / Finalize / Export da página PDF
183. Macro/Meso/Micro continuam como organização das ferramentas de modelagem, não
como substitutos das três etapas do fluxo. Trata-se de direção de produto aprovada,
ainda não de interface implementada.

### Prioridade e integração

- Prioridade imediata: tornar a carroceria funcional, especialmente para-brisas,
  cortes de portas, separação de painéis e refino das caixas de roda. Implementar o
  fluxo guiado depois dessas pendências; a documentação não inicia essa implementação.
- O amigo do Valnez já importa fixtures e rodas a partir de FBX e está implementando
  bodies. Informação fornecida pelo Valnez, sem prova local de importação de bodies.
- Caminho pretendido: Bodyworks → FBX → importador do amigo → mod no Automation.
  O pacote Blender/FBX intermediário já existe; falta adequá-lo e validá-lo para bodies.
  Não é necessário assumir que todo o empacotamento de mods será feito no Bodyworks.
- SDK/F2 continuam adiados para o desenvolvimento imediato do builder. A integração
  futura exige combinar contrato e testar no jogo; não declarar compatibilidade pronta.

### Rascunho

- Entrada orientada ao desenho de perfil: começar pela vista lateral e definir rodas,
  entre-eixos e volumes; desenhar caixas de roda e desenvolver a carroceria ao redor.
  Evitar exigir a silhueta completa antes dessas referências.
- Fluxo dividido em Lateral, Dianteira, Traseira e Topo, com canvas 2D correspondente
  a cada plano e autoria das linhas semânticas que a ferramenta já compreende.
  A ordem exata das três vistas após Lateral ainda será detalhada.
- Rodas precisam de escala e proporções reais: dimensão do aro e medida do pneu,
  incluindo largura e perfil. Exemplo ilustrativo: 225/45 R17; aro 17 sozinho não
  define o diâmetro externo. Mostrar referências dimensionais para desenhar os vãos
  e sua folga; isso não constitui simulação de suspensão ou esterçamento.
- Cada vista deve ter pequenos passos, orientação contextual e conceitos explicados
  brevemente por tooltips ou tutorial acompanhante. Exemplo: “Desenhe a silhueta do
  carro”, explicando que é o contorno externo visto naquele plano.
- Liberar Avançar assim que a linha solicitada tiver sido desenhada e atender à
  validação mínima daquele passo. As regras dessa validação ainda precisam ser definidas.
- Ao concluir o rascunho, gerar o modelo 3D com base nas linhas e abrir Modelagem.
  É geração a partir de curvas semânticas autoradas, não interpretação automática de
  uma imagem. A página PDF 160 não comprova esse mecanismo: conciliação entre vistas,
  curvas suficientes e geração são capacidades futuras a demonstrar.

### Modelagem

- Disponibilizar os ajustes tridimensionais existentes para trabalhar sobre o modelo
  gerado no Rascunho, preservando a autoria editável.
- Voltar ao Rascunho depois de editar em 3D foi levantado como questão de projeto,
  não decidido pelo Valnez. Definir propagação e preservação dos ajustes antes de
  implementar essa navegação; não sobrescrever edições silenciosamente.

### Finalização

- Exibir a carroceria finalizada em 3D para conferência e atribuição de paintslots
  pensados para o Automation: colunas entre janelas, para-choques, apliques de caixa
  de roda e outras regiões. Encerrar a construção exportando FBX.
- Separar cor/material de prévia, região geométrica e slot de destino. Nomes, IDs,
  quantidade de slots e codificação no FBX dependem do contrato do importador/jogo.
- Preservar a atribuição de regiões na exportação. Uma cor diferente na prévia não
  comprova paintslot editável no Automation. Permanecem válidos o mapeamento
  versionado e a validação de slots das páginas PDF 176–177 e 204.
- Incorporar Finalize/Export ao novo fluxo não remove UVs, morphs, diagnósticos,
  habitáculo ou outros requisitos anteriores; seu alcance e momento seguem o roteiro.


## 2026-12-05 · Adoção do padrão mínimo Mothership v1

Contexto: Valnez escolheu a organização documental do DS como referência e pediu
Bodyworks como primeira aplicação. Adotado o padrão compartilhado em
~/dotfiles/ai/PADRAO-PROJETOS.md: índice público, instruções curtas, arquitetura,
regras de UI, critérios de verificação e fontes separadas para decisões/roteiro/estado.
Mantidos nomes e histórico existentes; contratos locais começam em ARCHITECTURE,
sem criar documentos vazios para cada contrato proposto no PDF. Regras visuais
não copiam obrigações específicas da biblioteca para o aplicativo. Adoção documental
não aprova gates, compatibilidade ou conformidade integral da interface.


## 2026-12-05 · Escopo inicial do Rascunho guiado

Valnez confirmou três escolhas para a primeira versão:

- Rascunho gera a forma principal, com rodas, vãos e cabine; vidros, portas e
  separação de painéis ficam para Modelagem.
- Autoria por curvas editáveis por pontos, com orientação por passo. Desenho livre
  com conversão adicional não integra esta primeira versão.
- As vistas compartilham medidas e referências automaticamente, mantendo geometria
  coerente. Autoridade das medidas e tratamento de conflitos ainda serão definidos.

Destino aprovado: especificação implementável do Rascunho, incluindo passos,
validações, geração 3D e identificação dos bloqueios reais da carroceria.
Questões abertas e respectivas dependências no [mapa Wayfinder](../.scratch/rascunho-guiado/map.md).
Esta aprovação autoriza o planejamento; não altera a prioridade vigente do roteiro
nem decide a volta ao Rascunho após ajustes em Modelagem.


## 2026-12-05 · Experiência aprovada para o Rascunho guiado

Decisões confirmadas por Valnez em conversa Wayfinder. Detalham a direção de produto;
não demonstram geração multivista nem aprovam a implementação técnica.

### Entrada, referências e desenho

- Começar por canvas lateral sem carroceria pronta. Sequência: rodas e referências
  dimensionais → vãos → volumes e silhueta.
- Combinar imagens opcionais importadas pelo usuário com guias dimensionais do app.
  Na lateral, informar entre-eixos e marcar os centros das rodas na imagem para
  calibrar sua escala. Permitir trabalhar apenas com guias.
- Sugerir curvas de vãos ao redor dos pneus, editáveis por pontos, com possibilidade
  de apagar e redesenhar do zero. Não fixar formato circular.
- Desenhar a carroceria por curvas separadas, uma por passo: perfil superior,
  limite inferior e linha de cintura, destacando a linha solicitada na referência.
  O mapeamento técnico dessas linhas e os detalhes dos passos ainda exigem definição.

### Vistas e coerência

- Ordem: Lateral → Dianteira → Traseira → Topo; imagem opcional própria em cada vista,
  alinhada às medidas compartilhadas.
- Dianteira e traseira mostram como guias as alturas da lateral; usuário desenha
  larguras e contornos de meia carroceria, espelhados na outra metade.
- Mudanças entre vistas podem alterar medidas/curvas anteriores, com confirmação
  antes de aplicar alterações sobre o desenho existente. Algoritmo de conciliação pendente.
- Topo mostra comprimento, eixos e larguras definidos; autorar contorno externo e
  contorno da cabine por pontos e curvas, também em metade espelhada.

### Avanço, geração e conferência

- Avançar exige curvas obrigatórias completas e válidas. Problemas que impeçam
  geração bloqueiam; proporções incomuns e proximidade do pneu geram avisos.
  Condições verificáveis e tolerâncias ainda precisam ser especificadas.
- O aplicativo propõe superfícies entre as curvas. Arredondamentos e vincos podem
  ser definidos nos ajustes da fase de Modelagem; não exigir sua autoria no Rascunho.
- Conferir o 3D depois de concluir as quatro vistas, antes de confirmar Modelagem.
  Na conferência, destacar curvas autoradas sobre a carroceria; selecionar uma
  permite voltar ao passo correspondente e corrigir.
- Prévia 3D durante cada passo continua sem decisão; não assumir sua inclusão ou
  exclusão a partir da aprovação da conferência final.

### Depois da confirmação

- Depois de confirmar a entrada em Modelagem, Rascunho daquela versão fica para
  consulta, sem edição. Ajustes seguintes são feitos em Modelagem.
- Possibilidade de recomeçar: proposta aceita abre nova tentativa de Rascunho,
  preservando o estudo anterior. Regras exatas de cópia/reinício, armazenamento e
  desfazer a transição sem edições posteriores ainda precisam de contrato técnico.
- Esta definição substitui a pergunta em aberto sobre editar normalmente o Rascunho
  após trabalhar em Modelagem. Não introduzir propagação bidirecional nessa fase.

### Pendência central

Provar que as curvas autoradas determinam seções e superfícies coerentes no núcleo
existente. O código possui seções/curvas semânticas e espelhamento, mas isso não prova
reconstrução pelas quatro vistas. O [mapa](../.scratch/rascunho-guiado/map.md) mantém
as decisões técnicas abertas; a criação prematura de tickets não equivale a rota validada.


## 2026-12-05 · Rascunho como autoria guiada das linhas existentes

Valnez esclareceu que cada linha proposta no Rascunho é um tipo de linha já
existente em Modelagem. Rascunho é autoria guiada dessas mesmas linhas, com os
mesmos parâmetros e gerador; não um mecanismo novo de reconstrução multivista.
Essa definição corrige a hipótese anterior de exigir um gerador novo ou provar
novamente a geração inteira antes de planejar o fluxo.

Inspeção estática de src/core/canvas-edit.ts: canvasPaths já fornece curvas de
design, perfis, rodas e extremidades, com projeção de linhas existentes;
lineLabels identifica Silhouette, Greenhouse, Beltline, Shoulder line, Rocker e
Assoalho. Isso sustenta o reaproveitamento, sem constituir teste do fluxo futuro.

Trabalho técnico restante: mapear cada passo à linha/ferramenta e ao campo atual,
definir inicialização de parâmetros não desenhados e verificar integração dos
canvases, referências dimensionais, validação, persistência e transição para Modelagem.
Manter testes pertinentes do gerador e acrescentar os do novo fluxo; não tratar
esta decisão como certificação geral da geometria nem alteração da prioridade vigente.

## 2026-12-05 · Ombro comum para integração das caixas e para-lamas

Valnez aprovou usar a Shoulder Line como limite comum de integração, com a superfície
real da chapa determinando o assentamento. A curva de ombro pode subir acima do
capô central; a abertura e a profundidade interna continuam com autoria própria.
No schema existente, Shoulder Line é `widest` (segmento 3) e Beltline é `shoulder`
(segmento 2). Não renomear campos nem trocar essas curvas. O diagnóstico inicial
em conversa confundiu o nome interno com a semântica da interface e foi corrigido.

Centralizada a altura autoral do ombro para campo integrado, ajuste explícito,
diagrama e limite da peça separada. A peça considera o X final de sua faixa e o
ombro editado, em vez da Beltline da referência limpa. A abertura pode ultrapassar
o capô central quando o ombro oferece altura suficiente: a validação considera a
maior altura entre o topo central e o ombro, com a folga existente de 60 mm.
A busca de interseção começa pela face externa, evitando recortar o capô quando
há mais de uma superfície na mesma altura.

Compatibilidade: não reescrever curvas/aberturas de arquivos existentes. Aberturas
que já cruzam o ombro continuam avisadas; nesses trechos, a peça conserva uma faixa
mínima de 20 mm para não colapsar. Isso é uma exceção de compatibilidade, não aprovação
do encaixe. Para aplicar estritamente o limite, ajustar a abertura ou elevar o ombro.
A nova dependência pode alterar a faixa da peça ao mover o ombro; seus parâmetros
próprios permanecem. Não declara G2 nem ausência geral de auto-interseções.

## 2026-12-06 · câmera independente da geometria dos editores

Recortes por pontos recalculavam superfície e arredondamento a cada atualização
da câmera; o editor ainda adicionava um listener paralelo ao da cena.
`useOverlayGeometry` passa a ser o contrato compartilhado com CanvasOverlay:
autoria/seleção calcula pontos 3D; câmera/resize só aplica projeção. Recortes
simétricos mantêm ambos os lados prontos. Não guardar pixels no cache geométrico.
Testes verificam geração estável durante órbita e resize, invalidação após edição,
projeção atualizada e ausência de jobs/alteração do projeto durante órbita.

## 2026-12-06 · linguagem visual e refino com escopo

Linguagem visual e regularização são operações distintas. Presets geométrica,
geométrica arredondada, técnica, orgânica e escultural parametrizam a superfície;
refino corrige curvas existentes dentro de intensidade e deslocamento avaliados.
Herança por propriedade: global → região → linha → junção. Global ausente conserva
a forma autoral fora dos overrides; voltar a herdar remove só o override escolhido.
Grupos são seleções múltiplas, sem outra camada de deformação. Tratamentos anteriores
continuam legíveis; um novo override da mesma linha assume sua autoridade.

`visualLanguage` e `refineLocks` são extensões opcionais V3. Nenhum preset reescreve
seções ou pontos. Novos recortes consultam o raio herdado; recortes existentes só
mudam por seleção explícita. O refino pode atuar no carro, regiões, linhas, junções
ou nós; proteções conservam os nós e as alças. Aplicação valida a malha antes de
entrar numa alteração do histórico e descarta resultados de estudo obsoleto.
Continuidade é intenção do tratamento, não certificação geral G2/Class A.

Capô e porta-malas novos usam meia autoria com simetria central por padrão,
como os para-brisas. O usuário pode desligá-la antes de desenhar. Arquivos anteriores
não são convertidos automaticamente; porta e painel livre mantêm o comportamento.


## 2026-12-06 · prioridade de recortes e costura dos para-brisas

O vidro manual pode atravessar a faixa Greenhouse ocupada pelos pilares antigos.
Seu contorno passa a recortar também esses materiais; o pilar não interrompe mais
a borda. A autoria e os materiais fora do contorno são preservados.

Antes do rebaixo da vedação, nós numéricos próximos ao centro são alinhados à
mesma polilinha central da malha de origem. Agrupamento de até 0,05 mm fica restrito
a essa costura, evitando soldar bordas próximas de outras peças. Normais centrais
conservam componente lateral zero. A limpeza precede o rebaixo, que antes amplificava
lascas quase coincidentes. Fillets com desvio abaixo de 0,05 mm não geram fragmentos
menores que a tolerância de forma; o raio autorado continua no arquivo.


## 2026-12-06 · altura local das junções com os arcos

A altura do arco é relativa à junção lateral. Mover essa junção transladava também
os controles internos e acionava a proteção contra cruzamento antes de permitir
achatar suas pontas. Na edição vertical da junção, os offsets internos são
rebaseados para conservar suas alturas; pontos incluídos na seleção recebem o delta
uma única vez. A alça extrema acompanha o intervalo vertical até o nó vizinho para
não criar overshoot novo durante esse gesto. Seleção conjunta mantém as relações.
O teste do estudo recuperado baixa as pontas traseiras da Greenhouse em 53 mm,
conserva o centro e produz arco horizontal sem desativar as proteções geométricas.

A junção compartilha também o plano YZ do arco. Se o plano lateral estiver de
perfil na câmera, o arraste do ponto usa um plano transversal válido. A lista de
planos por nó é calculada no cache do overlay, sem trabalho de superfície na órbita.


## 2026-12-07 · autoria modular com conexão contextual

Módulo representa parte da forma; seção permanece perfil de controle. Entrada
experimental separada em Macro → Volumes, sem conversão automática de estudos.
Adicionar deve posicionar/conectar automaticamente na borda ou região pertinente;
copiar é recurso secundário de reutilização. Primeira operação: prolongar a borda
traseira livre com nós/arestas compartilhados, sem soldagem por proximidade.
Borda ocupada rejeita a operação com instrução de selecionar a última extensão.
Dimensões locais escalam nós e alças incidentes; fronteiras compartilhadas afetam
vizinhos. Não garante suavidade nem ausência de auto-interseção. Guias/controles
convencionais e refino da carroceria ficam indisponíveis no estudo modular.
Inventário e sequência em ROADMAP.md; formato opcional modularBody existente mantido.


Complemento da mesma etapa: catálogo de 13 formas iniciais, bordas frontal/traseira/
lateral, base neutra, prévia transitória, seleção na malha, alças dimensionais,
refino por pontos/Bézier e remoção. Inventário/limites consolidados no ROADMAP.
O Valnez pediu o conjunto em uma etapa, sem validações intermediárias. Isto não
aprova visualmente o conjunto nem exige converter arquivos convencionais.


## 2026-12-08 · editor principal por anatomia do carro

A operação genérica de extrudir bordas não corresponde aos destinos de cabine,
para-lamas e detalhes. Foi retirada do caminho principal após falhar no uso real.
O Valnez autorizou decisões autônomas de produto para entregar um fluxo utilizável,
descartando ideias anteriores que dificultem isso.

Novo começa numa carroceria editável. Partes têm destino físico e deformam a mesma
pele; não dependem da peça selecionada como origem de uma extrusão. Quatro silhuetas
alteram a forma imediatamente, com histórico e preservação dos detalhes adicionados.
A seleção contextual e os controles geométricos substituem a escolha de borda.
Arquivos e laboratórios anteriores permanecem acessíveis, sem migração automática.
Contrato geométrico/arquivo em ARCHITECTURE; alcance vigente em ROADMAP.
