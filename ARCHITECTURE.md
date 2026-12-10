# Arquitetura do Caetech Bodyworks

Estado inspecionado em 2026-12-05; protótipo 0.8.0. Direção de produto e fases:
[ROADMAP](ROADMAP.md). Decisões: [registro](docs/decisoes.md).

## Fronteiras e fluxo atual

| Área | Responsabilidade / restrição |
| --- | --- |
| src/core/project.ts | Modelo Project, valores iniciais, leitura/normalização e serialização. Sem renderer ou sistema de arquivos. |
| src/core/geometry.ts e módulos geométricos | Derivar malha de curvas/parâmetros; validar malha e restrições locais. Não constitui kernel robusto geral. |
| src/core/history.ts | Histórico da autoria; malha não substitui o projeto editável. |
| src/ui/ | React, editores, comandos e visualização Three.js; traduz gestos em autoria e histórico. |
| src/core/mesh-worker.ts | Entrada de worker para cálculo/refino usando o núcleo geométrico. |
| src/ui/useGeometry.ts e geometry-job.ts | Agendamento, resultados e exportação/refino assíncronos; fallback na thread principal. |
| electron/ | Arquivos, diálogos e ponte externa por preload/IPC restrito. Renderer com contextIsolation, sandbox e sem Node. |
| scripts/blender_bridge.py | Conversão intermediária e reimportação via Blender; não instala mods no jogo. |

Fluxo: gesto → alteração do Project/histórico → cálculo derivado → viewport.
Na edição de caixas, o worker agrupa mudanças em prévias interativas e agenda o
acabamento completo após 180 ms sem nova edição. Jobs finais obsoletos são cancelados;
a cena usa o projeto correspondente à malha recebida, enquanto o overlay mantém a
autoria atual. Exportação e refino explícito continuam usando qualidade completa.
Os editores de pontos compartilham `useOverlayGeometry`: mudanças de autoria/seleção
calculam amostras 3D dentro de `withGeometryCache`; órbita e resize apenas projetam
as amostras com a câmera atual. O editor de recortes mantém os dois lados em cache
para atravessar a simetria sem recalcular a superfície. A cena agenda uma atualização
de projeção por frame; o commit de Canvas/SVG é sincronizado antes da pintura.
Overlays não adicionam outro listener de câmera.
Caches limitados reaproveitam o body ao editar peças separadas e mantêm cópias próprias
dos buffers, para não serem invalidados pela transferência entre worker e renderer.
As rodas compartilham a altura autoral da Shoulder Line (`widest`, segmento 3),
via wheelShoulderHeight; Beltline (`shoulder`, segmento 2) é outra curva. A peça
separada limita sua faixa pela curva editada e assenta na malha real. A interseção
da abertura parte da face externa, permitindo ombro alto com centro rebaixado.
Exceção de compatibilidade para aberturas antigas acima do ombro: docs/decisoes.md.
Arquivo .caebody preserva autoria; GLB/FBX são saídas geométricas. Jobs devem respeitar
mudanças posteriores do estudo; nunca aplicar silenciosamente resultado obsoleto.
Núcleo de domínio permanece sem React, Three.js, Electron ou acesso ao disco;
o entrypoint de worker é infraestrutura de execução, não formato de domínio.

## Contrato local de projeto e migração

Fonte executável: src/core/project.ts (Project, parseProject, serializeProject).
`.caebody` é JSON: format `caetech-bodyworks`, versão gravada 3, units `mm`,
axes `X-longitudinal_Y-up_Z-lateral`. X longitudinal (frente negativa), Y vertical,
Z lateral; origem no centro da carroceria. Não converter para a convenção proposta
no PDF sem decisão e prova. Leitor aceita V1/V2/V3 e normaliza para V3; V1 migra
com recortes de roda desativados. Leitura não deve sobrescrever o arquivo original.

Autoria inclui dimensões, seções com IDs, layout, curvas, arcos/rodas e configurações
opcionais de janelas, refino e tratamentos. Campos e limites completos vivem no tipo
e parser; não manter uma segunda lista normativa divergente. Mudanças de schema
precisam de defaults/migração explícitos, teste de arquivo antigo e ida/volta.
Entrada inválida ou convenção não suportada deve produzir erro, sem conversão presumida.

## Contratos de saída e dependências

GLB usa metros. Pacote 3D contém intermediários, projeto e relatório; FBX via Blender
usa X lateral, Y longitudinal, Z vertical e frente -Y. A ponte reimporta o resultado
para comparar geometria/material/UV conforme verificações existentes. Consulte
[README — ponte](README.md#ponte-blender-e-fbx) e [TESTING](TESTING.md).
Blender é dependência externa de conversão; sua configuração pertence à máquina.

Contrato do Automation/importador de bodies: **não verificado**. Relato do Valnez:
o importador externo suporta fixtures/rodas e bodies estão em implementação.
Unidades, hierarquia, origem, materiais/paintslots, pivôs, UV, rig/morph/LOD e versões
aceitas precisam de evidência e de amostra aceita. Nada nesta documentação os aprova.

## Limites arquiteturais

Malha válida nos testes locais não prova ausência geral de auto-interseções, G2,
topologia de produção ou suporte no Automation. Rascunho guiado e paintslots são
futuros; Macro/Meso/Micro organizam o editor atual. Novas fronteiras e contratos
exigem decisão registrada, preservando autoria, histórico e projetos antigos.

## Contornos livres de superfície

`Project.surfaceLoops` é extensão opcional do arquivo V3: autoria Bézier fechada,
tipo window/panel, espelhamento, largura, profundidade e visibilidade. Arquivos
anteriores permanecem válidos. `surface-loops.ts` usa coordenadas canônicas
longitudinal u e transversal v (centro 0, Greenhouse ±1, Beltline ±2, Shoulder ±3,
Rocker ±4), independentes da resolução da malha. `surface-cuts.ts` deriva recortes,
vedação e peças, inclusive atravessando o centro do teto sem vedação central.

Um painel é a pele externa extraída, fechada com espessura de 2 mm, sobre um
encaixe rebaixado e fechado na carroceria. Vidros contidos acompanham a peça.
Ocultar remove sua visualização/exportação; desativar desfaz a operação derivada.
Não inclui articulação, interior nem corte booleano geral. O desenho cobre chapa
superior/lateral; tampas longitudinais e assoalho não fazem parte desse domínio.
Contornos do mesmo tipo não podem se sobrepor; podem compartilhar bordas.
`SurfaceTools` e `SurfaceOverlay` traduzem cliques/arrastes em autoria com histórico;
rascunhos incompletos não entram no projeto.

`SurfaceLoop.centerSymmetry` opcional preserva somente a metade autoral do vidro,
fechada pelo centro. `surfaceLoopCurve` deriva o contorno completo, sem junta central.
As extremidades permanecem no centro durante a edição. O corte de painel particiona
vidros/vedações anteriores preservando seu material; a extração exclui faces internas
e fecha/solda a peça antes de publicá-la.

## Arredondamento dos recortes

`SurfaceLoop.cornerRadii` guarda raios nominais em mm por ponto autoral, sem o
ponto repetido de fechamento. Ausência preserva arquivos anteriores. Novos vidros
usam 18 mm e painéis 12 mm; zero preserva o canto reto. Os raios da metade
simétrica são refletidos. Pontos colineares permanecem editáveis, mas não criam
um canto geométrico no recorte.

`surface-rounding.ts` constrói arcos tangentes na métrica local da chapa, limitando
a tangência a 45% de cada trecho adjacente. Tesselação busca erro de corda de
0,15 mm, limitada a 32 segmentos por canto. Trata-se de raio nominal no plano
tangente, não de fillet circular exato/geodésico numa superfície arbitrária.
A vedação/junta deriva um contorno interno com raio reduzido pela largura nos
cantos convexos e aumentado nas reentrâncias.
`stitchRoof` propaga nós na costura central antes de criar a vedação; suas novas
subdivisões também são propagadas às faces vizinhas.

Inserção/remoção de pontos preserva a correspondência dos raios; extremidades
centrais não podem ser removidas. Aplicação conjunta de raio é uma edição no
histórico. Conversão explícita de janelas anteriores desativa o gerador antigo
e cria contornos editáveis, preservando o original no histórico.

A limpeza de lascas pode trocar a diagonal entre faces do mesmo material,
preservando os pontos. Partições de preservação de material só processam vidro,
vedação e colunas; a pele pintada é recortada uma vez. Verificações de adjacência
são criadas sob demanda, e ciclos de limpeza param quando não há alterações.
Durante o arraste de pontos de recortes, a prévia usa menor resolução e retorna
à resolução final ao soltar, pelo mesmo agendador de jobs.


`visual-language.ts` resolve a herança global/região/linha/junção. O núcleo usa os
parâmetros no perfil transversal e nos fechamentos, incluindo tangentes e derivadas
nas bordas. `scoped-fairing.ts` opera curvas existentes com orçamento de deslocamento,
proteções e validação; o worker executa a operação sem bloquear a interface.
`VisualLanguageEditor` só compõe seleção e parâmetros. Grupos não deformam geometria.


## Estudo modular experimental · 2026-12-07

`modular-body.ts` conserva nós/arestas/superfícies e dimensões por módulo;
`modular-mesh.ts` deriva cascas e partes separadas. `ModularBodyEditor` integra
seleção/dimensões no histórico existente. `extendBodyModule` usa a borda u1 livre
no extremo X positivo, compartilhando-a com a extensão: não conecta bordas arbitrárias.
A entrada usa `createModularFrontProject`; não converte o estudo atual.
O caminho `Project.modularBody` substitui a geração convencional. Controles de
seções/guias e refino convencionais são isolados nessa modalidade; integração dos
recortes continua pendente. Seleção na malha usa faceModules derivado, reordenado junto às regiões de material; arquivo mantém apenas a autoria.

`module-catalog.ts` extruda bordas u0/u1/v1 livres em quatro trechos, preservando a
borda inicial e espelhamento; formas alteram elevação/afilamento, mantendo a base
inferior nas extensões longitudinais. Não insere um volume sobre uma chapa existente.
`ModularOverlay` memoriza amostras das bordas por autoria; câmera apenas projeta.
Gesto de dimensão tem uma transação de histórico e suporta Escape/cancelamento.
A prévia gera somente o novo módulo e usa grupo Three separado, não selecionável
nem exportável, com descarte de recursos ao atualizar/sair.


## Editor de carrocerias por regiões · 08/12/2026

`assembly-model.ts` é o domínio do fluxo principal. `ModularBody.assembly` opcional
conserva proporções, silhueta e partes anatômicas. O gerador deriva uma rede estável
de 65 perfis × 7 pontos: cabine eleva a região superior central, extremidades alteram
suas regiões e para-lamas usam os eixos reais. Aberturas são retornos da pele para
a caixa de roda; não usam a extrusão de borda do laboratório anterior.

A rede continua sendo autoria editável. Mudanças de proporções regeneram a base e
preservam os offsets locais de nós/alças por ID. Leitura não regenera nem converte
arquivos anteriores. Remoção guiada remove o modificador e mantém a pele de base.
Montagem por bordas é impedida sobre um projeto guiado para evitar metadados incoerentes.

`modular-mesh.ts` fecha os loops das extremidades com leques e gera espessura.
É solução para os perfis guiados, não triangulador geral para contornos arbitrários.
Regiões de vidro usam material 4; não geram interior ou vidros volumétricos com vedação.
Durante o gesto, a resolução cai para 4 subdivisões; após o gesto, volta à resolução
normal do worker. Câmera apenas projeta as amostras memorizadas do overlay.

`CarBodyEditor` coordena silhueta/partes, prévia sem autoria, campos e ferramentas
avançadas. Novo/entrada vazia usam a carroceria guiada; recuperação conserva o modo
original. `?editor=sections` permite entrada explícita no editor anterior, usada nas
suítes daquele fluxo. O fit aguarda a malha do projeto correto. IDs de picking não
entram no GLB; rodas e prévias são referências, não partes exportadas da carroceria.
