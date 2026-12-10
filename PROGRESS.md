# Progresso

## Snapshot publicado · 2026-12-10

Commit `1802c51` enviado com sucesso para origin/main em
https://github.com/valnezjr/caetech-bodyworks (público, MIT). Inclui fontes, testes,
exemplos, vendor, documentação e cinco skills; gerados locais ficaram fora.
Este registro sucede os estados de preparação e ausência de remoto abaixo.
Sem nova validação funcional; clone limpo continua pendente.

## Licença e preparação pública · 2026-12-10

Autor autorizou MIT com créditos e repositório público. LICENSE inclui copyright
de Valnez Júnior — Mothership Studios; metadados atualizados. README com badges,
navegação e captura real do editor. GitHub criado em
https://github.com/valnezjr/caetech-bodyworks ; envio do snapshot será conferido abaixo.
Links, ausência de arquivos acima de 50 MiB, diff e check verificados. Busca por
padrões comuns de credenciais nos arquivos candidatos não encontrou correspondências;
isso não constitui auditoria de segurança. Sem nova suíte geral ou clone limpo.

## Skills no molde do DS · 2026-12-10

Cinco skills reestruturadas a partir dos papéis do Mothership DS, com stack real,
escopo/limites, responsabilidades, fluxo, critérios e relatório de entrega.
Conteúdo adaptado ao domínio geométrico, Electron, arquivos e jobs do Bodyworks;
sem importar obrigações de biblioteca, SemVer ou publicação npm. Relação entre
papéis documentada em docs/DESENVOLVIMENTO.md, sem exigir agentes separados.
Verificação documental de links, seções e frontmatter; código funcional preservado.

## Processos de desenvolvimento · 2026-12-10

Adicionadas skills bodyworks-feature e bodyworks-bugs e guia único em
docs/DESENVOLVIMENTO.md: aceitação, implementação, reprodução, diagnóstico,
correção, regressão e critérios de conclusão. Exemplos com IA e uso manual.
Índices atualizados. Mudança só documental; links, frontmatter e diff verificados.
Nenhuma nova validação funcional ou publicação nesta etapa.

## Preparação para continuidade · 2026-12-10

Documentação de passagem solicitada pelo autor para amigos continuarem o projeto.
README reorganizado com instalação portátil, fluxo principal, limites e índice;
CONTRIBUTING e docs/CONTINUIDADE descrevem retomada, fontes ausentes e envio ao GitHub.
AGENTS/CLAUDE e guias de UI deixam de exigir dotfiles ou repositórios irmãos.
Três skills locais em .agents/skills orientam geometria, interface e validação.
Changelogs atualizados sem inventar versão ou publicação. Código funcional preservado.

Verificado nesta etapa: links locais dos documentos novos/alterados, frontmatter das
skills, caminhos das entradas de código, git diff --check, npm run check e npm run build.
Check e build passaram no ambiente local Node 26.14.0/npm 12.2.3. Build emite avisos
sobre diretivas use client do snapshot DS e bundle acima de 500 kB; não tratados aqui.
Não executados: suíte geral, UI, Blender real, clone limpo e instalação em outra máquina.
As falhas históricas abaixo não foram reavaliadas. Não houve validação humana nova.
Sem commit, remoto configurado, push ou licença nova. PDF de produto não incluído.


## Estado vigente · 2026-12-08 · editor principal de carrocerias

O Valnez relatou que a montagem por bordas não correspondia ao lugar das peças e
não era utilizável. Autorizou decisões de produto sem aprovações intermediárias,
priorizando um fluxo funcional. A extrusão de bordas deixou de ser o caminho padrão.

Novo e entrada sem recuperação começam numa carroceria editável, com frente, cabine,
traseira, vidros visuais e aberturas de roda. Quatro silhuetas mudam imediatamente;
detalhes adicionados são preservados. Seleção por região na malha/lista; proporções,
cabine, eixos, pneus, solo, alças e detalhes com destinos anatômicos definidos.
Cabine modifica a parte superior da mesma pele; para-lamas acompanham seus eixos.

Autoria opcional assembly no V3, rede estável e offsets locais conservados ao mudar
proporções. Fechamentos das extremidades e espessura; picking fica fora do GLB.
Durante o gesto, prévia leve; enquadramento aguarda a malha correta. O painel principal
não exige seções, bordas ou Bézier. Ferramentas anteriores continuam no modo avançado;
nenhum estudo foi convertido, apagado ou recarregado no app do usuário.

Validação final: check/build/diff --check; 12 testes de montagem guiada e laboratório
anterior passaram. Cobertura: quatro bases, simetria, fechamento, anatomia, offsets,
arquivo/histórico, extremos dos controles e folga dos arcos sobre os pneus. UI guiada passou em prévia sem autoria,
adição/remoção, silhueta, campos, arraste/teclado, Escape, undo/redo, salvar/abrir,
recuperação e GLB com materiais e sem rodas/prévia. UI geral por seções e camadas
passaram; laboratório modular anterior também passou. Capturas desktop e 1024×768
inspecionadas; rótulos e cabeçalho compacto ajustados. Aceitação humana continua separada.

Suíte geral intermediária: 22 arquivos, 18 passaram e 4 falharam (414 s).
Falha nova da montagem era arredondamento ao preservar offsets nulos; corrigida e
repetida no conjunto específico. Bridge passou fora do sandbox (4/4). Permanecem
as duas falhas anteriores de refine-body e wheel-performance/window-loading do
laboratório avançado; não declarar aprovação integral após os ajustes finais.

Limites: vidros são regiões visuais da pele, sem interior/vedação detalhada; rodas
são referência e não entram no GLB da carroceria. Sem portas articuladas, passagens
reais de ar, certificação G2/auto-interseção geral ou validação Automation/SDK.
Sem commit, publicação ou abertura de janela nativa. Detalhes em ROADMAP/ARCHITECTURE.

## Estado vigente · 2026-12-07 · composição modular experimental

Inventário e conjunto inicial implementados na mesma etapa, a pedido do Valnez.
Macro → Volumes oferece base modular neutra e exemplo de frente. Catálogo de 13
formas paramétricas em três famílias; encaixe frontal/traseiro/lateral sugerido pela
forma, com bordas compartilhadas, simetria e bloqueio de borda ocupada. Prévia
translúcida transitória antes de adicionar, sem alterar arquivo, histórico ou GLB.

Seleção por clique na malha/painel, contorno destacado, dimensões por campos/alças
3D/teclado, arraste agrupado no histórico e Escape, enquadramento, nome e remoção.
Refino recolhido reúne pontos, alças Bézier e tangentes. Duplicação fica secundária.
Controles convencionais não aplicáveis foram isolados. Edições rejeitadas pelo parser
mostram erro e conservam a última autoria; não garantem validade geométrica geral.

Não houve conversão do estudo aberto, commit, publicação ou abertura de janela.
Módulos são superfícies iniciais: não há vidros, portas, recortes de roda, caçamba oca,
aerofólio com suportes ou encaixe por eixo. Cabine prolonga a borda selecionada;
inserção sobre volume existente e conexão entre duas peças arbitrárias ficam futuras.
Dimensões podem mover fronteiras e afetar vizinhos. Sem certificação G1/G2 ou SDK.
Inventário e limites completos em ROADMAP.md.

Verificação: check/build/diff --check e testes modulares passaram; 13 formas foram
exercitadas no exemplo e na base neutra, com cascas fechadas e arquivos relidos.
UI modular cobriu adição/encaixe, clique na malha, arraste/teclado, histórico,
remoção, arquivo/recuperação, GLB e refino de ponto; UI geral passou.
Capturas modular-body.png e modular-catalog.png inspecionadas; validação do Valnez pendente.
Suíte geral intermediária: 20 arquivos, 17 passaram e 3 falharam (423 s): bridge,
refine-body e wheel-performance. Bridge passou fora do sandbox (4/4); duas falhas
anteriores permanecem. Não houve nova rodada integral após os ajustes finais;
verificações específicas finais registradas acima não são aprovação integral.

## Estado vigente · 2026-12-06 · teste dos tratamentos e cockpit LMH

Comparação controlada sobre o mesmo cockpit anterior: raios de recortes de 90 mm
alteraram 0 mm da chapa; linguagem orgânica regional alterou até 19,99 mm; refineBody
até 0,061 mm. Os três casos geraram malhas fechadas. Esses controles não reconstroem
a arquitetura dos volumes e não justificavam declarar o resultado anterior realista.

Base LMH corrigida com seção de teto abaulada, borda mais baixa/estreita e tangentes
compartilhadas entre teto/lateral. Autoria em profileBezier existente, gerada por
canopy-profile.ts, preserva edição/persistência V3. Centro com tangente horizontal;
ombro mantém tangente original; influência desaparece fora da cabine. Para-brisa
alongado e cantos de 70 mm. Não foi implementado um novo fillet volumétrico genérico.
Comparação amostrada da nova forma: até 157,68 mm de diferença; shapePenalty zero.

Inspeção das capturas em close/3D/frente/lateral/superior: cockpit menos quadrado;
carroceria completa continua sem aprovação visual do Valnez e sem fidelidade
comprovada à 499P. Estudos anteriores e sessão aberta permanecem preservados.
Verificações: check/build/diff --check, UI geral e close/normais/GLB passaram;
seis testes LMH e core/base LMH passaram. Comparação de cinco variantes e vistas
finais inspecionadas. Suíte geral: 162 testes, 159 passaram, três falharam (433 s).
Uma falha era serialização de -0 introduzido nos novos controles; corrigida por
normalização, com persistência e auto-windows 2/2 aprovados na repetição. As outras
duas são as já registradas em refino e wheel-performance/window-loading. Sem nova
rodada integral após normalizar o zero; não declarar suíte integral aprovada.
Exemplo examples/lmh-endurance.caebody atualizado e relido sem perda de autoria.

## Estado vigente · 2026-12-06 · revisão das bases LMH e supercarro

Refeitas as estações das duas bases: para-lamas com cristas mais largas, menores
vales transversais, pontões/cintura menos estrangulados e cobertura traseira contínua.
LMH: envelope autoral de 5.000 × 2.000 mm, entre-eixos de 3.100 mm e canopy de
1.130 mm. Referências visuais: Ferrari 499P, Toyota GR010 e Peugeot 9X8; coordenadas
estimadas, sem afirmar réplica dimensional. Interpolação longitudinal refinada no LMH.
Nariz com menor profundidade e raios transversais maiores nas duas bases.

LMH agora usa para-brisa por surfaceLoops e laterais ajustadas automaticamente
à cabine, ambos editáveis. O antigo contorno lateral fixo deixou de servir à superfície.
Para-brisa do supercarro foi redesenhado após a verificação detectar borda aberta.
A ordem vertical dos fechamentos foi corrigida: shapePenalty é zero nas duas bases.
Dois critérios antigos de core foram atualizados para a redução aprovada dos vales.
Projetos existentes não são migrados nem substituídos: escolher a base cria a nova
forma. Faróis, entradas, asas e demais acessórios ficam para personalização posterior.
Fixtures e body selecionável no Automation continuam sem validação no SDK/jogo.

Verificação: check/build, diff --check, UI geral, UI do supercarro (arquivo e GLB),
close/GLB LMH e sete testes específicos passaram. Core/base LMH e ajuste automático
(2/2) passaram na repetição após as correções; bridge passou fora do sandbox.
Capturas LMH e supercarro inspecionadas. Suíte geral intermediária terminou em
451 s: 15/20 arquivos passaram. Falhas: auto-windows/core (corrigidas e repetidas
nas suítes afetadas), bridge (passou fora do sandbox), refine-body e wheel-performance
(falhas já registradas). Não houve nova rodada integral após as correções; não
declarar aprovação integral. Exemplos lmh-endurance e supercarro-motor-central em
examples/ (arquivos .caebody gravados/relidos). Aprovação visual do Valnez pendente;
sessão aberta preservada.

## Estado vigente · 2026-12-06 · base Supercarro / hipercarro

Nova opção em Macro → Volumes → Base inicial: proporções de motor central-traseiro,
cabine baixa e larga, nariz curvo, cintura recuada, ombros traseiros altos e cobertura
do motor. Dezesseis seções; frente e traseira têm curvaturas distintas. Para-brisa,
janelas laterais simétricas e vigia são contornos por pontos. Toda a autoria continua
editável no formato V3; nenhum vínculo obrigatório com o preset fica no projeto.

Curvas iniciais usam o mesmo interpolador monotônico do LMH, extraído sem alterar
sua fórmula. Check, build e diff --check passaram. Seis testes específicos de
supercarro/LMH passaram; UI criou a base pelo catálogo, preservou a seleção sem
substituir o estudo, salvou arquivo e exportou GLB com vidros. Três vistas inspecionadas.
A primeira rodada geral foi interrompida pelo executor; a repetição concluiu 160
testes, 158 aprovados e as mesmas duas falhas anteriores (refine-body/janelas
automáticas e wheel-performance/window-loading). Nenhuma falha nova. A UI geral
também passou em edição, histórico, recuperação, abrir/salvar, GLB e câmeras.
A sessão aberta do usuário foi preservada.

## Registro anterior · 2026-12-06 · linguagem visual, órbita e junções

Meso → Linguagem visual reúne cinco presets (geométrica, geométrica arredondada,
técnica, orgânica e escultural), parâmetros e regularização das curvas existentes.
Seleção global, por região, linhas/grupos, junções, recortes ou pontos. Herança por
propriedade e retorno à autoria/herança; grupos não criam outra deformação.
Proteções de linhas/nós, intensidade e deslocamento avaliado. Aplicação valida a
malha antes do histórico; arquivos V3 anteriores continuam sem estilo obrigatório.
Não há certificação geral G2/Class A.

Os dois overlays usam cache compartilhado de amostras 3D. Câmera/resize só projetam;
Canvas e SVG são atualizados no mesmo frame. Recortes mantêm os dois lados simétricos
em cache. Teste de contrato acusa cálculos de superfície fora do cache/gestos e
listener de câmera duplicado. Órbita e resize não reconstruíram o contorno nem
iniciaram jobs; edição invalidou o cache e a órbita seguinte voltou a reutilizá-lo.
FPS headless não comprova fluidez na GPU do desktop.

Capô e porta-malas novos começam com simetria central, desligável antes do desenho.
O vidro traseiro manual passa pelos pilares antigos sem o degrau do contorno.
Costura central normalizada antes da vedação: a fixture com portas e dois
para-brisas densos permanece fechada, com dois painéis, preservando a autoria.

Mover a junção vertical rebaseia os offsets do arco para conservar os pontos
internos; alças extremas evitam overshoot novo. O estudo recuperado aceita baixar
53 mm nas pontas traseiras da Greenhouse, conservando o centro e achatando o arco.
Seleção conjunta move o loop uma vez. A junção oferece também YZ e pode ser arrastada
na vista frontal. Proteções contra cruzamento continuam ativas.

Verificações: check, build e diff --check passaram. Execução integral: 153 testes,
151 passaram; continuam as duas falhas anteriores em refine-body (seis bases com
janelas prontas) e wheel-performance (window-loading/moldura aberta). Os ajustes
finais da junção foram cobertos também por regressões específicas de canvas e pelo
arraste real de 53 mm, com desfazer/refazer. Contrato dos dois overlays passou.
UI: surface-orbit, wheel-performance, bezier-planes, greenhouse-junction,
visual-language, rear-windshield e surface-cuts --basic --refined passaram.
Estilos: preset, região, seleção múltipla, herança, proteção/refino individual,
arquivo, recuperação e GLB conferidos. Capturas de linguagem visual, vidro traseiro
e junção antes/depois foram inspecionadas; aprovação visual do Valnez continua separada.

Pendência identificada na conversa: Macro → Silhueta e cabine ainda reutiliza uma
linha e sua influência transversal. A autoridade sobre o perfil geral dos volumes
não foi implementada; registrada no ROADMAP. A sessão de trabalho aberta não foi
recarregada nem substituída; recuperação consultada apenas para cópias de regressão.

## Registro anterior · 2026-12-06 · refino automático e raios por canto

Novos vidros e painéis recebem raios nominais de 18/12 mm por padrão, derivados
na métrica da chapa, com tesselação por erro de corda. Cada canto tem raio próprio;
seleção individual/múltipla/todos aplica um valor em uma alteração de histórico.
Zero mantém o canto reto; valores grandes são limitados ao espaço local. Pontos
numerados podem ser inseridos/removidos sem redesenhar, preservando raios e
protegendo extremidades simétricas. Prévia mostra o mesmo contorno derivado do corte.

Conversão explícita traz as janelas anteriores ao editor e desativa o gerador
anterior; original permanece no projeto/histórico. Refino não destrói os pontos
originais. Ausência de cornerRadii preserva arquivos existentes; botão Refinar
contorno permite aplicar o tratamento a eles.

Casos de arredondamento revelaram junções T na costura do teto e na vedação.
Nós são propagados entre os dois lados da carta UV e entre a vedação e faces
vizinhas. Painéis são novamente particionados após criar a vedação; limpeza
numérica é feita também depois do rebaixo. Leques que se tocam apenas num vértice
são separados antes da espessura, sem soldar esse contato singular novamente.
Fixture panel-rounded-windows conserva a conversão que cruza a porta.

Verificação final: check/build passaram; 18/18 testes específicos passaram,
inclusive porta densa, orientação e espessura. Suíte geral completa com concorrência
limitada: 130 testes, 128 aprovados, duas falhas anteriores (refino de seis bases e
moldura de window-loading). UI geral e fluxo de cantos passaram; rodada final
`surface-cuts-ui --basic --refined` verificou prévia leve/final, raios em lote,
inserção/remoção, histórico, GLB, arquivo e recuperação. Close e GLB do caso denso
passaram em `test:surface-rounding`; imagem surface-rounded-close.png inspecionada.
Algumas tentativas concorrentes foram encerradas pelo ambiente ou excederam a
espera de teste; as rodadas finais foram feitas separadamente. Não declarar nível
AAA ou validação humana; provas gerais de auto-interseção continuam pendentes.

Na discussão seguinte, Valnez pediu avaliar refino de amassados e junções das
linhas com os arcos dos para-choques. Inspeção confirmou fairCurve/global Refino e
tratamento Integrada existentes; tangentes das curvas incidentes ainda não são
acopladas globalmente. Evolução proposta registrada no ROADMAP, sem declarar esse
novo operador de continuidade implementado.

## Estado vigente · 2026-12-06 · simetria central e correção da porta

Para-brisa/vigia iniciam em simetria central: o usuário desenha uma metade,
a oposta aparece a cada ponto. O início vai ao centro; Enter completa o fim no
centro quando necessário. A autoria guarda a metade (centerSymmetry opcional);
a curva completa é derivada sem vedação central. Arraste mantém as extremidades
no centro e deriva a metade oposta. Simetria pode ser desligada antes do desenho.

Reproduzido o contorno real da porta a partir de cópia somente de leitura da
recuperação local, sem alterar a janela/arquivo do usuário. Extração incluía faces
internas e não particionava corretamente vidro/vedação anteriores. Agora corta
essas regiões preservando materiais, extrai só a pele e fecha/solda a peça.
Outro caso de arraste revelou UVs da vedação interpolados através da costura do
teto pelo lado errado, levando fragmentos do para-brisa para as portas; interpolação
agora desembrulha essa costura. Dois fixtures preservam os casos de regressão.

Check/build, UI geral, janelas anteriores e ponte externa fora do sandbox passaram.
Suíte geral: 14/17 arquivos passaram; bridge falhou no sandbox e passou isolado
fora dele (4/4). As outras duas falhas isoladas são as já conhecidas: refino de seis
bases e moldura de window-loading. Não declarar suíte integral aprovada.
Conferência final: surface-loops 13/13; desenho por pontos passou com arraste
simétrico, histórico, GLB, arquivo/reabertura e carregamento do contorno real da
porta. surface-cuts-3d.png e panel-door-regression.png inspecionados: pele e vidro
continuam integrados no caso exercitado, sem os fragmentos indevidos. Aprovação
visual do Valnez permanece pendente; não há prova geral de ausência de auto-interseções.

## Estado vigente · 2026-12-05 · vidros e painéis por pontos

Micro → Vidros e painéis permite desenhar para-brisa, vigia, janela lateral,
porta, capô, porta-malas e painel livre clicando na chapa. Enter/primeiro ponto
fecha; Esc cancela; Backspace retira o último. Pontos podem ser arrastados;
suavização, espelhamento, vedação/junta e profundidade são editáveis. Autoria
persiste em surfaceLoops opcional no V3, com desfazer/refazer e recuperação.
A janela lateral manual desativa o gerador lateral anterior ao concluir o desenho.

Vidro e vedação seguem a normal da chapa, inclusive atravessando o centro do teto.
Painéis são peças fechadas de 2 mm, preservam vidros contidos e exportam como nós
separados no GLB. Ocultar mantém encaixe rebaixado fechado; desativar desfaz a operação.
Não há dobradiças/interior, corte booleano geral, desenho nas tampas/assoalho ou
separação autoral de habitáculo/carroceria. Essa separação continua adiada.

Verificações: check, build, test:ui, test:windows e test:surface-cuts passaram.
10/10 testes de surface-loops passaram: persistência/histórico, rejeições, vedação,
centro do teto, vidro dentro da porta, vizinhos, caixas de roda, capô/porta-malas e LMH.
Interface exercitada com cliques/arraste reais, cancelamento, ocultar/restaurar,
GLB, arquivo e reabertura. Imagens surface-cuts-3d.png e surface-panel-hidden.png
em test-results inspecionadas. Aprovação visual do Valnez continua pendente.
Core isolado: 10/10 passaram. Suíte geral não concluída: npm test e execução
direta não concluíram durante a conferência; interrompidas. Uma tentativa terminou
com 44 testes aprovados e 8 arquivos cancelados por promises pendentes, sem
certificação da causa. Não declarada aprovada.
Estado anterior tinha duas falhas conhecidas de refino.

## Estado vigente · 2026-12-05 · nariz curvo, assimetria e vidros LMH

Após Valnez apontar frente plana, simetria longitudinal excessiva e borracha
estirada, a base passou a ter canopy avançado (ápice em t=.425), cobertura traseira
mais baixa e fechamento frontal com profundidade variável de 70–320 mm, distinto
da cauda. O nariz tem curvatura em planta e em 3D; não é uma parede transversal.

Janela do LMH desenhada no plano lateral físico e projetada de volta na cabine,
com cantos arredondados e subdivisão adaptativa por erro em milímetros. Borda
inferior medida com desvio máximo de ~0,42 mm. Inversão da superfície usa passos
amortecidos e permanece no domínio da faixa, evitando convergir para extrapolações.
Contorno continua Bézier editável. Vedação de 6 mm, rebaixo de 1 mm; vidro curvo,
mais opaco, com normais autorais na viewport e no GLB. A forma não é mascarada por
uma imagem: malha e materiais são exportados.

O recorte de contornos côncavos acumulava cortes internos de muitas orelhas
triangulares. ConvexPieces agora une partes adjacentes quando a união é convexa,
preservando área e contorno. No LMH, 113 pontos geraram 22 partes por região, em
vez de 111 triângulos. Cálculo local caiu de ~30 s para ~4,9 s. Isso é medida local,
sem garantia de FPS/latência em todo estudo ou GPU.

Verificações finais: check/build, oito testes específicos (forma, linha da janela,
união convexa, malha e vedação), UI geral e QA de close/GLB passaram. Suíte completa:
110/112 aprovados. Continuam as falhas anteriores de refino das bases com janelas
e molduras do fixture window-loading; não afirmar aprovação integral.
Capturas lmh-window-before/after-side.png e -3d.png, lmh-corrected-3d.png,
lmh-corrected-side.png e lmh-corrected-top.png em test-results. Closes e vistas
3D/superior finais inspecionados. Regressões em tests/lmh-body.test.ts; QA disponível
por npm run test:lmh-windows. Janela e arquivos ativos do usuário preservados.
Para ver a nova autoria inicial, criar novamente a base LMH; estudos já salvos não
são reescritos. Para-brisa frontal e peças aerodinâmicas continuam pendentes.


## Estado vigente · 2026-12-05 · reconstrução LMH com referências

Valnez rejeitou a primeira base por forma genérica. Refiz a autoria em
src/core/lmh-preset.ts após observar vistas de lançamento do Ferrari 499P e do
Peugeot 9X8, com pesquisa web e inspeção de imagens locais em memória de trabalho.
Fontes: https://www.fiawec.com/en/news/la-ferrari-499p/7470 e
https://www.media.stellantis.com/em-en/peugeot-sport/press/new-peugeot-9x8-hypercar-designed-to-race-1632572845.
As coordenadas são estimativas de desenho, não medições oficiais ou homologação.

Correspondências: Silhouette é nariz/capô/canopy/cobertura central; Greenhouse é
a borda do canopy estreito; Beltline é o pé da cabine e o canal interno junto aos
para-lamas; Shoulder Line acompanha as cristas das rodas e desce nos pontões;
Rocker define o rebaixo lateral e Assoalho mantém a base larga. A nova base usa
19 seções, curvas Bézier com tangentes compartilhadas, tratamento arredondado das
linhas superiores, pontões rebaixados/escavados e um vidro lateral por lado.
Não usa envelopes Macro nem campos Meso adicionais para compor essas linhas.

Assoalho da base a 80 mm: parser ampliado de 150–450 para 50–450 mm, preservando os
valores de arquivos existentes. As outras bases continuam iguais. Aberturas têm
folga sob os ombros; a penalidade amostrada da forma é zero e a malha validou.
Vidros, molduras e materiais fazem parte da geometria e do GLB, não de um desenho
sobreposto. Para-brisa frontal, asa, tomadas e outras peças aero não foram gerados.

Check/build, teste específico de proporções/forma e UI geral passaram. Electron
headless percorreu as cinco bases, exportou GLB e verificou edição, histórico,
salvar/reabrir. Capturas finais lmh-side.png, lmh-3d.png, lmh-front.png e lmh-top.png
em test-results. 3D com reflexos inspecionado; validação humana continua pendente.
A suíte geral terminou com sinal 143 antes de concluir, tendo reproduzido a falha
anterior de refino das bases com janelas. Não declarar suíte integral aprovada.
A repetição conjunta de núcleo/janelas automáticas também terminou com sinal 143;
o teste específico das proporções LMH passou. Refinar a nova base sem vidros passou
com intensidade completa; com vidros não concluiu a repetição. Isso continua como
limitação do refino de janelas, não uma aprovação dessa operação no novo estudo.
Vidro lateral final conserva a curvatura (flatness 0, rebaixo 2 mm) e as colunas
acompanham a pintura, evitando a faixa preta retangular fora do contorno da janela.
Janela e projetos do Valnez preservados; nenhuma alteração em .scratch.


## Estado vigente · 2026-12-05 · base LMH

Adicionada opção LMH · protótipo em Macro → Volumes → Base inicial. Silhueta genérica
com 13 seções, nariz baixo, cabine estreita, motor central-traseiro e ombros elevados
sobre os dois eixos. Comprimento autoral de 5000 mm e entre-eixos de 3150 mm;
medidas iniciais de desenho, sem contrato regulamentar. A base usa os controles e
curvas existentes, sem vínculo permanente ao preset ou mudança de schema.

A curva de ombro conserva 850 mm na estação dianteira e 870 mm na traseira, acima
do capô central (560/680 mm). Aberturas e malha validaram; a penalidade transversal
amostrada foi zero. As demais bases mantêm a autoria anterior.

Check/build, 10 testes do núcleo e UI geral passaram. Electron headless percorreu
as cinco bases, incluindo LMH: GLB distinto, edição de junção, desfazer/refazer,
salvar e reabrir passaram. Fixado viewport do teste em 1600×1050 e aguardada a
escrita real do GLB para evitar ler a mensagem de uma exportação anterior. Capturas
lmh-side.png, lmh-3d.png e lmh-front.png em test-results; lateral e 3D inspecionadas.
A sessão e os arquivos de trabalho do Valnez foram preservados.

Suíte completa intermediária: 105/108 aprovados. Além das duas falhas anteriores
nas janelas, havia uma contagem fixa de seis bases no teste de vidros automáticos;
substituída por bodyPresets.length+2. Os dois testes de vidros automáticos passaram
na repetição, incluindo a nova base LMH.
Não declarar a suíte integral aprovada nem validação humana da nova silhueta.


## Estado vigente · 2026-12-05 · ombro comum e capô rebaixado

Aplicada a direção aprovada pelo Valnez: Shoulder Line como referência comum de
integração, com assentamento na chapa real. Corrigido o diagnóstico anterior:
`widest` já é a Shoulder Line; `shoulder` é a Beltline. O volume integrado já usava
a linha correta. Centralizada sua altura em wheelShoulderHeight para campo,
ajuste explícito, diagrama e peça separada. Esta última passa a limitar sua faixa
pelo ombro autoral no X final, abandonando a Beltline da referência limpa.

Abertura admite ombro acima do capô: a folga superior de 60 mm considera a maior
altura entre centro e ombro. A interseção parte da face externa, preservando os
volumes elevados quando o perfil cruza a mesma altura mais de uma vez. A autoria
existente não é reescrita. Aberturas antigas acima do ombro mantêm aviso e uma faixa
mínima de compatibilidade de 20 mm, evitando colapso da peça. A nova dependência
permite ao ombro alterar a faixa da peça, mantendo seus parâmetros próprios.

Verificações finais: check/build passaram; 28 testes de rodas/ombro passaram.
UI geral passou. Regressão de peças separadas passou novamente após o ajuste de
continuidade, incluindo Box/Esportivo, body intacto no GLB, histórico e recuperação.
Caso novo com capô a 600 mm, abertura a 630 mm e ombro elevado passou em malha,
interface, duas peças, GLB e recuperação. Capturas wheel-shoulder-3d.png e
wheel-shoulder-front.png em test-results inspecionadas: prova de seção rebaixada,
não um carro de competição acabado nem validação estética pelo Valnez.

A execução completa intermediária teve 103/107 testes aprovados. As duas regressões
novas de encaixe foram corrigidas e passaram no conjunto final de 28; permanecem
as duas falhas anteriores de janelas (refino das bases e moldura do fixture
window-loading). Não declarar a suíte integral aprovada. Nenhuma janela de trabalho
ou arquivo do usuário foi alterado. Não há prova geral de G2/auto-interseções.


## 2026-12-05 · recuperação de refino/exportação e diagnóstico de protótipos

Jobs explícitos de refino/exportação agora encerram o worker e liberam os comandos
após 60 s sem resposta ou erro de desserialização, preservando a autoria. Mantido
fallback existente para falha de inicialização/execução. Regressão em
`tests/loading-ui.mjs`, acessível por `npm run test:loading`.
Check/build e UI geral passaram. Execução inicial de npm test: 11 arquivos passaram,
três falharam; repetição detalhada fora do sandbox aprovou bridge e confirmou duas
falhas preexistentes no núcleo: refino das seis bases com janelas e molduras do
fixture window-loading. A alteração desta etapa não modifica o núcleo geométrico.
Os quatro casos novos (timeout/erro de comunicação em refino/GLB) passaram.
A suíte de carregamento foi interrompida na espera do fixture real, cuja falha de
moldura foi reproduzida no núcleo; não declarar suíte integral aprovada.

Pedido seguinte do Valnez: investigar limitações para LMH/LMDh/LMP1 e protótipos com
para-lamas acima do capô. Inspeção confirma campo de roda extinto em widest (segmento
3), encaixe da peça separada limitado pela lateral, abertura limitada por s.roof-60,
e três massas longitudinais fixas. Diagnóstico em conversa; sem alteração dessas
restrições nesta etapa.


## Estado vigente · 2026-12-05 · desempenho, retorno do fender e acabamento superior

Valnez relatou desempenho ruim nas caixas e enviou closes do hatchback: encaixe
interno do fender, linha no capô e marcas na janela/faixa pintada sem reflexão.

Desempenho: descartados cálculos fora do suporte dos campos de roda, removido cálculo
de relevo lateral quando seu valor é zero, preparados segmentos da borda e adotadas
chaves numéricas no refinador. Cache limitado do body separado conserva cópia dos
buffers após transferência. Abertura não depende da malha assíncrona para reconstruir
suas curvas. A cena reaproveita guias/seções pela forma e acompanha o snapshot da malha;
não reconstrói todas as guias a cada ajuste de projeção de uma peça separada.

Na seção de caixas, edição recebe prévia em worker sem o custo das normais/refino finais.
Após 180 ms sem mudança, recebe acabamento completo. Jobs finais obsoletos são
cancelados; exportação conserva o cálculo completo. Em duas amostras locais, o
cálculo final caiu de ~4,1 s para ~2,2 s no integrado e de ~1,27 s para ~0,66 s no
separado. Ajustes seguintes da prévia ficaram em ~90–150 ms. No fluxo de interface,
entradas antes medidas em ~800–1600 ms ficaram em ~76–170 ms, conforme carga da execução.
O primeiro cálculo de estudos complexos e a finalização ainda podem ser demorados;
não é certificação de fluidez da GPU do Valnez.

O retorno interno da peça separada agora se prolonga até a abertura do body, com
material Wheelwell, preservando a superfície externa do fender. O projetor de encaixe
ignora paredes internas da caixa para não ancorar na superfície errada. Partes seguem
fechadas, simétricas e nomeadas como antes; o body não recebe a deformação da peça.

Capô/janela: misturar controles físicos e controles de deslocamento mudava de base
bruscamente ao cruzar seções. No hatchback salvo, havia salto de ~35 mm no capô. A
transição avalia as duas superfícies na mesma base; topo refinado usa passagem suave,
e faixas superiores/laterais preservam continuidade por mistura espacial. Normais
numéricas inválidas em saltos remanescentes usam a normal da malha. A faixa pintada
junto ao vidro acompanha rugosidade, metalização e intensidade de reflexão da chapa;
acabamento preto e borracha mantêm materiais próprios.

Verificações: check/build e 103 testes passaram. Interface geral, caixas, canvas e
sliders no Electron headless passaram, incluindo GLB, histórico, cancelamento e
recuperação. Teste de resposta confirma última edição preservada e abertura sem
reconstrução após retorno do worker. Acrescentados testes de transferência/invalidação
de cache, continuidade dos três perfis superiores, retorno interno e material pintado.
O teste geral de UI agora aguarda o campo após undo/redo, em vez de ler antes do efeito.

Lida uma cópia em memória de ~/Downloads/Hatchback moderno  validação_2.caebody;
original e janela do usuário preservados. Capturas finais de capô, janela e fender em
`test-results/hatch-hood-comparison.png`, `hatch-window-comparison.png` e
`hatch-fender-return.png` inspecionadas, com remoção das marcas reproduzidas e retorno
alinhado. GLB do estudo validado com normais finitas e unitárias. Conferência pelo
Valnez no estudo ativo e na GPU dele continua pendente.

## 2026-12-05 · integração do volume com a chapa

Retomada após Valnez apontar que a etapa anterior não resolveu o resultado no body.
Corrigidas duas causas: normais recalculadas pela triangulação irregular do recorte,
e descarte global do refino quando uma única faixa gerava faces delicadas.

A chapa agora deriva suas normais da superfície autoral já deformada, com orientação
externa, união entre segmentos e simetria no teto. O retorno interno mantém família
separada. Normais acompanham subdivisão, soldagem, janelas, viewport e GLB; o recorte
de janelas preserva normais autorais existentes e calcula as restantes como antes.

O refino faz até três passes. Uma divisão instável é cancelada localmente e a decisão
é compartilhada pela aresta vizinha, sem cancelar o restante do body. Candidatos são
conferidos após a deformação e arredondamento das coordenadas. O caso Overfender
agora preserva fechamento e continua recebendo refino em regiões estáveis.

Novo comando em Arcos de roda → Volume → Forma e perfil do volume:
“Ajustar volume à chapa”. Calcula largura e altura da crista com 80 mm de espaço até
Shoulder Line, mantendo abertura, projeção, outro eixo e histórico. Altura da crista
aceita agora 80–900 mm, permitindo volumes baixos que o antigo mínimo de 200 mm
impedia. Sem campo novo; arquivos anteriores conservam valores e formato V3.
Sem espaço para a crista mínima, o comando é desabilitado com orientação no painel.
O limite continua sendo `widest`/Shoulder Line, conforme decisão existente; Beltline
não substitui esse limite. Aberturas que cruzam o ombro seguem independentes e avisadas.

Verificações: check/build e 98 testes passaram, incluindo quatro bases/dois eixos,
encaixe, normal externa, persistência/histórico e refino local no caso delicado.
Interface geral, rodas (novo comando com undo/redo) e canvas passaram; salvar/reabrir,
recuperação e GLB exercitados. Teste adicional da normal central do teto passou após
ajuste de simetria. Teste visual `node tests/wheel-integration-ui.mjs` compara normais
com posições idênticas, aplica o ajuste à chapa e verifica normais unitárias no GLB.
Disponível também como `npm run test:wheel-integration`.

Capturas 3D/lateral em `test-results/wheel-integration-comparison*.png` e
`wheel-integration-fit*.png` inspecionadas: redução dos reflexos irregulares e transição
mais suave no estudo de teste, com redução das cristas solicitadas além da faixa útil.
Conferência no projeto real pelo Valnez continua pendente. Janelas do usuário intactas;
nenhuma certificação de auto-interseção geral ou compatibilidade com o jogo.

## 2026-12-05 · precisão e estabilidade das caixas de roda

Valnez priorizou caixas de roda antes de vidros e portas: melhorar ajustes e resultado
na carroceria. Investigação encontrou recorte fixo em 24 segmentos e cálculo da borda
com aproximação independente. Contorno agora inclui nós autorais e subdivide conforme
erro à corda, compartilhado pelo recorte e pelo relevo da borda. No arco circular de
1200 × 600 mm, erro medido caiu de 1,285 para 0,349 mm (24 para 60 segmentos).
Isso mede aproximação lateral, não acabamento geral da superfície.

Refino de bordas verifica também quartos de aresta para detectar relevos estreitos.
A regressão Overfender revelou faces que se achatavam depois da deformação. O refino
agora rejeita o candidato completo se a geometria projetada apresentar faces quase
degeneradas; conserva a malha anterior sem remover faces ou criar junções T.
Sem alteração de schema, parâmetros salvos ou autoria. Casos delicados podem manter
menor resolução de refino para preservar a integridade da malha.

Testes novos: erro do contorno nos nove formatos, nós próximos e borda estreita fora
do meio da aresta. Check/build e suíte completa passaram (95 testes). Interface geral,
rodas e canvas passaram nos fluxos exercitados: eixos, gestos/alças, histórico,
arquivo/recuperação e GLB. Portas/processos exigiram execução fora do sandbox.
Teste visual de rodas passou a aguardar a atualização da malha e dois frames antes
das capturas. Capturas lateral/3D inspecionadas; nenhuma janela do usuário foi alterada.

Pendência principal: volumes fortes no modo de deformação integrada ainda mostram
ondulações e transições insatisfatórias junto à chapa. Não considerar o acabamento
aprovado nem as caixas concluídas. Próximo foco é a integração do volume com a lateral,
além da conferência no estudo real pelo Valnez; vidros e portas vêm depois.

## 2026-12-05 · adoção documental Mothership v1

Padrão compartilhado em ~/dotfiles/ai/PADRAO-PROJETOS.md, ligado às instruções
compartilhadas; Bodyworks é a primeira adoção. README indexa as fontes. AGENTS
orienta leitura por tarefa. ARCHITECTURE, UI_GUIDELINES e TESTING descrevem
fronteiras/contratos, critérios de interface e verificação, sem certificar dívidas.
Título e prioridade antiga do README atualizados; janelas laterais deixam de aparecer
como totalmente futuras. Decisões e histórico anteriores foram preservados.

Só documentação: nenhuma funcionalidade implementada, dependência atualizada ou
janela aberta. Validação desta entrega: links locais e scripts documentados, diff
sem erros de whitespace; não foram executados testes de software.

Próximo trabalho: para-brisas, portas/painéis e refino de caixas de roda. Interface
mantém paleta local literal; acessibilidade/temas e contrato Automation não estão
certificados. Fluxo guiado e paintslots continuam futuros.


## 2026-12-03 · Reflexos da chapa junto às janelas

Investigação da coluna A identificou normais recalculadas pelos fragmentos do
recorte: a triangulação irregular mudava os reflexos sem alterar a superfície.
O recorte agora interpola as normais da carroceria anterior e as conserva na
soldagem, chapa e colunas, tanto na viewport quanto no GLB. A vedação usa essas
mesmas normais no assentamento. Vidro e borracha mantêm famílias independentes.
Não suaviza posições nem corrige ondulações anteriores ao recorte.

Check/build, suíte completa e testes de interface geral/vedação passaram; captura 3D do hatch
inspecionada. Conferência no estudo específico do Valnez continua pendente.

## 2026-12-03 · Segmentação da borda de borracha

Correção adicional após close do usuário: a seção arredondada não resolvia os
segmentos aparentes do contorno. Janelas sem Refinar tentam agora a amostragem
mais fina já usada no refino; o recorte precisa validar antes de substituir a
malha. Casos numericamente delicados preservam a estratégia original. Teste visual
passou a usar cabine sem refino; regressão mede o erro de aproximação das curvas.
Valnez informou que parece estar funcionando após a alteração.

## 2026-12-03 · Acabamento da borracha das janelas

Vedação com perfil arredondado e relevo de 0,6–1,5 mm, conectado às inclinações
da chapa e do vidro. A subdivisão conserva os triângulos projetados do contorno,
inclusive nos cantos côncavos, sem deslocar os vértices originais de chapa/vidro.
Material mais fosco, sem metalização, também na exportação GLB. Sem novos sliders.

Check/build, 85 testes, interface geral, teste visual dedicado e Electron passaram.
Capturas em perspectiva e lateral geradas; close em perspectiva inspecionado.
Sessão ativa preservada; conferência no estudo específico do Valnez ainda pendente.

## 2026-12-03 · Processamento Refinar carroceria

Novo botão no topo executa o processamento em worker, com feedback Refinando
carroceria, aplicação única no histórico e comparação por Desfazer/Refazer. O
refinamento fica persistido no projeto; se o usuário alterar o estudo durante o
processamento, o resultado antigo não substitui as alterações novas.

Interpolação longitudinal de dimensões e ajustes dos perfis usa Hermite monotônica
ponderada pelos intervalos, eliminando a quebra de inclinação do ajuste linear.
Curvas Bézier têm suas alças regularizadas com os nós preservados; curvas físicas
são tratadas no espaço físico. Perfis Bézier de parametrização compatível recebem
interpolação suave dos controles entre seções. As dimensões, posições de seções,
vincos marcados e definições de roda/alargador não são redefinidos. Não é escultura
global de pontos nem uma garantia geral de G2 ou remoção de autointerseções.

Incluída a evidência da foto: a coluna B recebe limites paralelos na projeção lateral,
e a moldura é calculada por afastamento físico da borda, em vez de uma largura fixa
no parâmetro UV. O contorno recebe amostragem mais fina; a prévia refinada usa a
mesma resolução longitudinal 12 da exportação. A largura da moldura pode ser reduzida
uniformemente para caber nos cantos. Não se apagam os contornos editados nem materiais.

O recorte valida duas estratégias de precisão, solda coincidências até 0,001 mm e
evita centroides em faixas submicrométricas quando necessário. Cada candidato precisa
passar a proteção de forma e o fechamento/degeneração da malha; correções conservadoras
são tentadas antes de rejeitar o processamento e preservar o estudo original.

Check/build, 84 testes, interface geral, prova Electron com GLB alterado e teste
dedicado de refino passaram. Casos incluem seis bases com janelas, alargadores
separados, redução de oscilações, seções/vincos preservados, coluna B afunilada,
salvar/reabrir, recuperação e histórico. Capturas antes/depois em reflexos inspecionadas.
Validação visual no estudo específico do Valnez continua pendente; sessão ativa intacta.

## 2026-12-03 · Janelas automáticas pela cabine

Gerar janelas laterais agora produz o conjunto ajustado à cabine; Ajustar
automaticamente à cabine refaz o conjunto existente em uma operação de histórico.
O gerador amostra a altura real entre Greenhouse e Beltline, encontra a faixa útil,
posiciona pilares A/B/C e cria loops com cantos arredondados e margens proporcionais.
A traseira evita o bico estreito de uma coluna C excessivamente inclinada.

Vidro plano, rebaixo de 3 mm e moldura fina de 8 mm vêm preparados. A largura da
moldura pode cair automaticamente para 6 ou 4 mm quando necessário à curva. Cabines
curtas recebem janela única. A divisão lateral permite regenerar com uma ou duas
janelas; cores, transparência e acabamento das colunas são preservados.
Os loops continuam editáveis, sem acrescentar controles deslizantes ao fluxo inicial.
As dimensões antigas ficam secundárias e indicam quando o desenho por loops as
substitui. Restaurar contornos permite voltar à geração pelas dimensões.

Conferidos básico, hatch de validação, hatch contemporâneo/clássico, sedã e SUV:
geração em um clique, superfícies fechadas com uma ou duas janelas, normal dos vidros,
reajuste após retoque, undo/redo, recuperação e preservação dos materiais. Capturas
3D do básico e hatch inspecionadas. Check/build, 80 testes, UI geral, prova Electron
e teste dedicado de ajuste automático passaram. Sem validação SDK ou alteração da
sessão desktop ativa do Valnez.

## 2026-12-03 · Janelas pelo editor de linhas e acabamento reconstruído

O diagrama lateral saiu do fluxo principal. Janelas agora usam CanvasOverlay com
loops fechados, nós, gizmo XY, alças Bézier, subdivisão, seleção múltipla e histórico.
O lado de edição acompanha o lado visível da câmera; a geometria continua simétrica.
Contornos antigos com quatro deslocamentos viram a base dos loops sem migração
destrutiva. Campos de geração, acabamento e materiais ficam recolhidos por padrão,
assim como as opções do editor. Aplicar acabamento suave preserva o contorno e
define vidro plano, rebaixo de 5 mm e moldura de 18 mm.

Recorte local substituiu o arranjo de retas infinitas sobre a carroceria inteira.
Contornos simples côncavos são decompostos para recortar as faces; interseções de
arestas são compartilhadas e propagadas às vizinhas. A montagem solda os vértices
coincidentes antes de identificar as bordas da moldura, evitando desconexão em
alças curvas. A moldura vira uma faixa entre bordas ordenadas, sem deformar os
triângulos interiores antigos. O desenho valida margens, cruzamentos e espaço da
moldura sem recalcular as restrições de todos os perfis em cada movimento.

Vidro, moldura e chapa têm famílias de normais próprias na viewport e no GLB.
Vidros planos recebem a normal analítica de seu plano, eliminando reflexos herdados
da moldura e ruído de triângulos pequenos. Material e acabamento da chapa permanecem
independentes do assentamento. A estrutura não adiciona espessura industrial ou SDK.

Prova Electron cobre pontos e alças no carro, undo/redo, GLB alterado, painel sem
sliders expostos e normais constantes nos quatro vidros exportados. Capturas 3D com
e sem controles foram inspecionadas. Avaliação no modelo específico do Valnez segue
pendente; nenhuma sessão desktop aberta foi reiniciada nesta etapa.
Check/build, 78 testes, UI geral, arquivos/recuperação das janelas e prova Electron
passaram. A inspeção final confirmou os loops sobre o lado visível e o painel
compacto; o GLB dos quatro vidros planos passou a verificação de normais constantes.

## 2026-12-03 · Vidros refináveis, silhueta completa e Surface Flow inicial

Janelas ganharam margens padrão maiores e ação para recuar contornos existentes.
Cada janela tem quatro pontos arrastáveis no diagrama lateral, com ajuste numérico,
simetria, restauração e limites contra inversão do contorno ou perda da coluna B.
Rebaixo lateral e planificação por plano ajustado a cada vidro criam assentamento
na moldura e retiram o abaulamento herdado da chapa. A projeção mantém X/Y e recua
o vidro para dentro do body; não adiciona interior nem espessura industrial.

Corrigida a interpolação UV através da costura 1→0 na subdivisão. Faces que ainda
atravessam essa costura não recebem material de janela; a projeção trabalha apenas
nos vértices das faces de vidro/moldura. A triangulação evita leques degenerados;
eventuais lascas colapsam a menor aresta compartilhada até 0,25 mm.

Silhouette agora inclui meridianos dianteiro/traseiro até o assoalho. Seus pontos
e alças controlam a superfície e encontram os arcos superior/inferior existentes.
Integração dos fechamentos redistribui os deslocamentos entre arcos por interpolação
cúbica, com intensidade por extremidade e ação conjunta. Preserva os próprios arcos;
não declara G2 nem tangência global da carroceria. Projetos antigos mantêm a leitura
anterior até ativar essa integração.

Surface Flow inicial em Meso → Linhas de design → Relevos e rebaixos: linha principal,
paralelismo/convergência/divergência, distância, intensidade e região de influência.
As dependências propagam a altura, preservam ajuste local Bézier e rejeitam ciclos.
Excluir uma principal solta suas dependentes. Design Flow entre painéis extraídos,
redes de juntas e continuidade G2 permanecem no inventário futuro.

Exportação calcula a geometria em worker, com feedback de processamento e pintura
da interface antes do trabalho. Recálculo da superfície mantém o último resultado
visível e o envio de alterações já agrupa trabalhos pendentes. Validação real no
Electron headless: pontos/colunas/material alteram GLB, meridiano frontal arrasta
e Surface Flow pode ser configurado pela interface. Sessão ativa do Valnez preservada.
Check/build, 77 testes, UI geral, UI de janelas (arquivo/recuperação/histórico) e
prova Electron passaram. A prova desktop também exige o indicador de processamento
visível durante a exportação. Captura 3D inspecionada; avaliação manual pelo Valnez
e validação no SDK continuam pendentes.

## 2026-12-03 · Primeiras janelas laterais integradas

Micro → Janelas e colunas gera uma ou duas janelas por lado. A faixa padrão é
Greenhouse → Beltline; Beltline → Shoulder fica disponível como alternativa.
Colunas A/B/C preservam regiões da chapa, com largura, inclinação e posição da B
editáveis; margens, moldura, tinta/opacidade/rugosidade do vidro e acabamento das
colunas persistem no projeto e participam do histórico.

O vidro substitui faces do body, sem chapa opaca duplicada. Partição em UV mantém
a superfície original e materiais separados na viewport e no GLB. Lascas Float32
são tratadas por colapso compartilhado de arestas de até 0,25 mm, sem apagar faces
isoladas e abrir buracos. Projetos antigos e janelas desativadas mantêm a malha anterior.
Sem interior, espessura, para-brisa ou editor livre de loops nesta primeira etapa.
Windows/Window_Trim/Window_Pillar são candidatos, targetSlotId permanece nulo.

Conferidos geração, materiais, salvar/reabrir, recuperação e undo/redo no navegador;
inspeção visual lateral/3D e roundtrip GLB → FBX no Blender 4.5.17 passaram.
Check/build, 72 testes da suíte e UI geral passaram. A verificação adicional de
faixa curta, colunas nos extremos e body sem arcos também passou. Teste dedicado
da interface disponível em `npm run test:windows`. Validação manual pelo Valnez
continua pendente; nenhuma janela desktop ou recuperação ativa foi alterada.

Atualizado em 2026-12-02. Fonte cumulativa: `~/Downloads/Caetech_Bodyworks_v0.16.pdf`;
as páginas 194–213 são a especificação de engenharia vigente.

## Estado

- Proteção dos fechamentos superiores (2026-12-03): Valnez relatou pinçamento
  frontal que desapareceu após Ctrl+Z. O gesto original não pôde ser identificado
  apenas pela imagem. Reprodução local demonstrou que mover o centro da Beltline
  frontal 250 mm para cima atravessava a Greenhouse sem limite nem penalidade.
  A proteção antes verificava ordem vertical só das faixas inferiores.
- Fechamentos agora preservam espaço de 8 mm entre curvas superiores adjacentes,
  mantendo os 20 mm anteriores nas inferiores. Amostragem inclui grade mais densa,
  nós e meios dos trechos Bézier. A proteção é nas tampas, sem impedir o ombro
  elevado na lateral. O projeto original não é reescrito.
- Testes de canvas passaram para frente/traseira, subir Beltline, descer Greenhouse,
  fechamento e imutabilidade da origem. Regressão adicional exige um gesto no
  histórico e restauração exata por desfazer/refazer. Caso da imagem não é declarado
  diagnosticado; a proteção cobre a reprodução encontrada, não toda auto-interseção.
  Check/build, 70 testes, UI geral e regressão de curvas/canvas passaram.

- Refino Bézier completo do alargador (2026-12-03): contorno externo, perfil global
  e perfis locais por seção em Meso → Arcos de roda → Volume → Refinar com Bézier.
  Atalhos frontal/superior/traseiro e seleção de qualquer seção. Seções herdam o
  global até serem personalizadas; herança pode ser restaurada. Borda da roda
  preservada por padrão, destravável explicitamente; início do assentamento ajustável.
  Espelhamento lateral e cópia independente entre eixos preservados.
- Curvas opcionais no V3: sem migração e sem alterar formas de arquivos anteriores.
  Contorno desloca a faixa externa e respeita espaço na chapa; perfil altera a
  geometria transversal. Mais amostras radiais sustentam o refino. Presets reiniciam
  curvas explicitamente, com Desfazer. Editores têm pontos/alças, densidade, modos
  alinhado/independente, ampliação e Esc cancelando o gesto sem fechar a janela.
- Check/build e 69 testes passaram. Fluxo com gestos reais validou alças, contorno,
  perfil local, densidade, destravar/travar borda, herança, cancelamento, undo/redo,
  cópia entre eixos, arquivo salvo/reaberto, recuperação e GLB com quatro peças.
  Posições do Body no GLB permaneceram idênticas. UI geral passou; capturas dos
  editores de contorno e perfil local conferidas. Regressão dos editores antigos
  passou. Conversão real GLB→FBX→Blender preservou Body e os quatro alargadores
  refinados, sem erro em UVs. Validação pelo Valnez pendente.

- Presets Esportivo/Box corrigidos (2026-12-03): Suave, Esportivo e Box passam a
  selecionar construção separada explicitamente, inclusive em projetos antigos.
  Antes os botões podiam manter o gerador legado e deformar o body.
- Núcleo da peça usa largura de referência única por eixo, com perfil transversal
  próprio. Removida a interpolação até largura amostrada fora do teto, que causava
  saltos e dobras nos presets largos. A faixa externa é limitada à lateral; se a
  faixa solicitada sai da chapa, seu alcance é reduzido ao último apoio real.
  Consulta de apoio usa o índice espacial sem disparar busca de ponto mais próximo.
- Regressão da interface começa no modo legado, clica Esportivo/Box e exige peças
  separadas e posições do Body idênticas no GLB. Capturas de ambos em 3D/reflexos e
  lateral conferidas. Prova geométrica verifica continuidade do núcleo e apoio de
  toda a borda dos dois presets. Projetos salvos não são migrados automaticamente;
  reabrir o app e reaplicar o preset carrega a construção corrigida. Check/build,
  66 testes, UI geral, fluxo de caixas e regressão dos dois presets passaram.

- Assentamento dos alargadores (2026-12-03): removido o afastamento uniforme na
  borda externa. Um projetor lateral consulta os triângulos reais do body após
  deformações; a faixa externa da peça converge suavemente para essa superfície.
  O núcleo até 60% da largura preserva seu perfil independente. Apenas a faixa
  de assentamento acompanha a chapa. A casca de 3 mm termina 0,5 mm acima da
  superfície e 2,5 mm dentro dela, evitando fresta e z-fighting no contorno.
  A carroceria não recebe alterações; as peças continuam separadas no GLB/FBX.
- Teste geométrico mede todas as linhas da borda contra a malha real e verifica
  a entrada da espessura na chapa. Regressões anteriores foram corrigidas para
  distinguir núcleo independente de faixa de assentamento. Teste do sedã salvo
  com quatro peças passou sem avisos de malha, sem escrever no arquivo original.
  Check/build, 65 testes, UI geral e fluxo de peças/GLB passaram. Conferência
  visual em vista lateral realizada no estudo básico de teste.

- Alargadores sobrepostos em malhas separadas (2026-12-03): Meso → Arcos de roda →
  Volume → Criar alargador separado. Gera duas peças simétricas por eixo, fechadas,
  orientadas e com espessura de 3 mm. Recorte e autoria do body são preservados;
  projeção, forma, perfil, seções locais, influência e acabamento atuam na peça.
  Arquivos antigos continuam no modo legado; ativação é explícita por eixo.
- Referência macro e ajuste de montagem único por eixo evitam herdar ondulações
  locais das linhas; Character Lines não alteram as peças. Encaixe é de peça
  sobreposta, não união contínua com a carroceria. Não há solda ou boolean integrado.
- Worker, viewport, recuperação, histórico, GLB e ponte Blender preservam os objetos.
  Teste de interface compara bytes das posições do Body no GLB antes/depois,
  verifica nós próprios, desfazer/refazer e recuperação; captura conferida.
  Suíte com 63 testes e três regressões específicas passou (uma nova prova acrescenta
  encaixe sem ondulação). Conversão real GLB→FBX→Blender manteve Body e dois
  alargadores, com erro máximo de posição ~0,000215 mm e UVs preservados.
  Validação do encaixe no estudo aberto do Valnez permanece pendente.
- Próxima etapa pedida: ferramenta de loops por pontos para vãos de vidro e
  contornos de divisões entre portas, para-lamas, para-choques e demais painéis.
  Sequência registrada no ROADMAP.md; a ferramenta ainda não foi implementada.

- Recuo da mistura de referência (2026-12-03): Valnez demonstrou que a proteção
  estrutural das caixas substituía a carroceria por outra superfície e criava
  degraus/pinçamentos extensos. Removida essa mistura da geração. O recorte volta
  a seguir a superfície autoral; não há independência estrutural aprovada do fender.
  A proteção de relevos Character Lines continua restrita ao seu campo escalar.
  O teste da referência neutra foi substituído por regressão contra substituição
  da superfície autoral. Não houve alteração no arquivo salvo nem migração.
  Check/build, 61 testes e UI geral passaram. Captura do sedã salvo conferida:
  retirados os degraus extensos introduzidos pela mistura. O acabamento e os
  pinçamentos anteriores não são declarados resolvidos por essa retirada.
  Os registros abaixo sobre independência estrutural descrevem a tentativa retirada.

- Integração de capô, piso e caixas (2026-12-03): assoalho acompanha o arco inferior
  dos fechamentos; topo/piso usam atenuação quintica na ligação longitudinal.
  Recorte amostra a superfície real antes de cortar, evitando recalcular a curva
  com os pontos já truncados. Costura remove faces colineares e refaz junções T.
- Independência das caixas, conforme correção do Valnez: toda a faixa externa,
  moldura e retorno preservam referência local sem relevo de Character Lines nem
  deformação herdada das linhas laterais. Proporções macro e parâmetros próprios
  de recorte/fender/borda continuam ativos. A autoria lateral permanece editável;
  sua contribuição geométrica volta suavemente fora da faixa protegida.
  Não é uma peça separada ou um contrato de produção; a malha continua integrada.
- Caso real do sedã salvo: removida a duplicação de vértices que coincidem na
  representação Float32 final, descartando apenas faces colapsadas/duplicadas.
  Sua malha passou na validação; o arquivo original não foi modificado. A geração
  isolada nessa rodada levou cerca de 35 s sob carga; desempenho ainda precisa de
  trabalho e não é resolvido pelo loader.
- Check/build, 61 testes, UI geral, fluxo de caixas com GLB e planos Bézier passaram.
  Regressões cobrem borda estável ao editar linhas, relevo ativo entre eixos,
  superfície original acima do recorte, piso ligado ao fechamento e malha fechada.
  Visibilidade de setas/hooks também validada nos planos e no fluxo de curvas.
  Captura do sedã salvo em Reflexos conferida: independência visível; o acabamento
  da transição ainda exige avaliação no estudo atual do Valnez. A validação de malha
  não comprova ausência geral de pinçamentos. Arquivo original preservado.

- Visibilidade de setas/hooks (2026-12-03): hooks com fundo escuro, aro claro,
  símbolos maiores, hastes mais espessas, rótulos ampliados e afastamento mínimo
  maior. Alvos de hook passam a 40 px e espaçamento entre controles a 44 px.
  Setas com haste de contraste duplo, ponta contornada e alvo de 28 px; letras
  dos eixos maiores. Posição visual continua derivada, sem mudar autoria.
  Check/build e regressão dos planos passaram; captura superior conferida.

- Loader provisório de inicialização (2026-12-03): HTML/CSS independente do bundle,
  com marca, indicador e “Preparando o editor e a carroceria…”. Primeira montagem
  recebe um frame inicial para exibir a tela; loader sai após os frames de montagem
  do React. Respeita movimento reduzido e expõe status acessível. Build/check e UI
  passaram; teste com JavaScript retido confirmou loader visível antes do bundle e
  removido ao montar o editor. Captura conferida. Não reduz o tempo de geometria.

- Leitura dos planos Bézier (2026-12-03): vista superior passa a manter X horizontal,
  como a lateral; removido o enquadramento ampliado exigido pela orientação vertical
  antiga. Canvas informa os eixos editáveis e o eixo preservado em cada plano.
  Regressão confirma arraste vertical sem Alt nas alças alinhadas: XZ altera Z e
  preserva Y; XY altera Y e preserva Z, com undo integral. Check/build, planos e UI
  passaram; suíte completa com 57 testes passou após a correção do ombro.
  Captura superior conferida. Não são duas curvas independentes: ambas
  as projeções editam a mesma tangente 3D e compartilham X.
- Corrigida a referência do limite do fender: Shoulder Line é o ponto `widest`
  (índice 3); `shoulder` (índice 2) é a Beltline no schema histórico. Limite, diagrama
  e regressão agora usam a linha exibida como Shoulder Line na interface.
- Abertura gráfica: processo iniciado como serviço de usuário `caetech-bodyworks`,
  independente da duração do comando. Serviço ativo e janela com título do estudo
  confirmados pelo compositor. Não apagada a recuperação nem encerrada a edição.

- Caixas de roda: limite do fender/borda pela Shoulder Line real, incluindo autoria
  das linhas (2026-12-03). Campo perde influência suavemente nos 80 mm abaixo do
  ombro e zera nele/acima. Retorno interno interpola linearmente o deslocamento
  da borda até zero no fundo; elimina a barriga causada pelo campo radial na parede.
  Abertura mantém suas dimensões salvas; diagrama mostra o ombro e avisa se o recorte
  o cruza, orientando corrigir altura/centro. Crista/influência desenhadas são as
  solicitadas, com texto explicando o limite aplicado. Não há migração de autoria.
  Check/build, 57 testes, UI, fluxo de caixas e sliders nativos com GLB passaram.
  Falta validação do Valnez no estudo específico.

- Character Lines sem enrugamento abrupto (2026-12-03): trajetória interpolada com
  Hermite monotônica, perfil de relevo sem cúspide central e com término suave,
  incluindo entrada/saída longitudinal e aproximação do plano de simetria.
  Subdivisão local em três passes acompanha a deformação antes de aplicá-la;
  arestas compartilham vértices para preservar o fechamento. Autoria e schema
  preservados; a superfície derivada das linhas existentes muda com a correção.
  Check/build, 55 testes, UI geral e regressão dos planos Bézier passaram.
  Captura de hatchback com relevo de 45 mm conferida em navegador invisível.
  O estudo específico da imagem do Valnez ainda precisa de validação no app;
  não se declara prova geral de auto-interseção para linhas sobrepostas/extremas.

- Hooks opostos (2026-12-03): entrada e saída ficam simultaneamente visíveis,
  cada uma com projeção verde e roxa: quatro hooks por âncora interna/junção.
  Caminhos coincidentes da junção são reunidos sem controles duplicados.
  Removido o seletor Entrada/Saída; os dois lados são arrastados diretamente.
  Extremidades abertas continuam mostrando apenas a tangente existente.
  Planos, setas de translação, simetria e modos ponto/linha são preservados.

- Ajustes de edição e leitura visual (2026-12-03): Shoulder line pode subir acima
  do capô; a proteção superior usa cruzamentos do perfil transversal amostrado,
  preservando piso, simetria e limites longitudinais. Isso não é análise global de
  auto-interseção. Regressões cobrem elevação válida, persistência/mesh e cruzamento.
  Caixas de roda abrem em Abertura, com ícones nas etapas, mapa do eixo selecionado,
  esquema de projeção/influência e indicação dos ajustes compartilhados pelos eixos.
  Nenhum parâmetro removido. Mantidos os planos de edição.
- Hook verde da junção: fechamento oferece XY além de YZ/XZ; na junção selecionada
  mostra a alça verde do fechamento junto à lateral. Plano selecionado é preservado
  pelo nome ao alternar pontos, em vez da posição na lista. Regressão arrasta a alça
  do fechamento em XY e verifica undo. Check/build, UI geral, fluxo de caixas,
  sliders nativos e regressão dos planos passaram. Validação visual do Valnez pendente.

- Correção dos hooks Bézier (2026-12-03): os dois pares aparecem por padrão;
  o par XZ tem hook roxo, com espaçamento e interação próprios. Arrastá-lo ativa
  seu plano sem exigir troca prévia de vista. O botão permite ocultar o outro par.
  Check/build, UI geral e regressão XY/XZ passaram; a regressão cobre arrastar
  o hook XZ enquanto XY está ativo e preservar a altura. Validação do Valnez pendente.

- Controles Bézier mais legíveis: pontos/alças maiores, halo e contraste de hover,
  áreas de clique ampliadas e rótulos Entrada/Saída. Apenas o par do plano ativo é
  manipulável; o outro é uma prévia opcional sem captura de cliques. Alças curtas
  são afastadas na tela com posição real indicada; o afastamento fica fixo durante
  o gesto. Espaçamento evita pontos próximos e pontas do gizmo, sem mudar autoria.
  Eixos têm pontas com áreas de clique maiores e procuram posição livre; alças são
  desenhadas acima dos pontos para evitar interceptação. Os 51 testes passaram;
  regressões dos planos e do alinhamento verificam a posição real das tangentes.
  O posicionamento evita também os painéis flutuantes. Suas áreas são medidas
  apenas quando o layout muda; não se refaz essa leitura a cada movimento de câmera.
  Regressão do fechamento dianteiro verifica o elemento sob o cursor antes de arrastar.

- Bézier e desempenho: dois pares projetados das mesmas tangentes 3D, planos
  XY/XZ/YZ indicados por cor e seleção explícita da vista, modo livre opcional e
  alcance maior das alças. Perfis aceitam deslocamento em X com costura entre
  segmentos; corrigido o zero axial na mistura com uma curva ausente.
  Seção selecionada com linha espessa/pontos claros; Macro → Seções usa seu perfil.
- Malha/validação em Worker local verificado no Electron; resultados pendentes
  não podem ser exportados. Cache por operação e curvas indicativas amostradas
  apenas quando a autoria muda; órbita reaproveita os pontos. Guias ocultas não
  são geradas, objetos são reutilizados na seleção e renders são agrupados por frame.
  No sedã salvo, cálculo isolado das seis guias: cerca de 460 → 57 ms com o cache;
  isso não é uma medição de FPS da interface.
- Check/build, 51 testes, UI geral, regressão de curvas e teste dos dois planos
  passaram. Teste nativo confirmou Worker, alteração real do GLB, undo/redo e
  recuperação; órbita confirmou não recalcular a amostragem das curvas. Capturas
  dos planos e da seção destacada conferidas. Falta a validação do Valnez no app.

- Refino de fenders: término suave do campo de relevo, suavidade ajustável,
  interpolação monotônica das seções e subdivisão local da malha antes de deformar.
  Painel dividido em Abertura/Volume/Borda; Volume abre com projeção, influência,
  suavidade e bases Suave/Esportivo/Box. Esquema lateral compara os três limites;
  ajustes finos permanecem recolhidos, sem remover controles.
  Check/build, 48 testes, UI geral e sliders no Electron passaram; estes verificam
  a nova suavidade por mudança real no GLB. A malha continua fechada e simétrica.
  Aparência derivada atualizada sem alterar o estudo original do Valnez.
  Validação visual do Valnez continua pendente.

- Correção funcional dos sliders de fender/borda: reproduzido no Electron que
  mudar Projeção lateral atualizava a autoria, mas mantinha `fender.enabled=false`;
  os GLBs antes/depois eram idênticos. Ajustar o fender agora ativa o volume;
  perfil/largura da borda ativam projeção inicial de 12 mm. Projeção zero continua
  desativando a borda. Recortes desativados deixam seus controles desabilitados,
  com reativação explícita e sem perder autoria. Regressão em
  `tests/wheel-sliders-native.mjs` compara GLBs após gestos nos sliders reais.

- Caixas/fenders: autoria independente por eixo, nove recortes iniciais com pontos
  editáveis, seis estilos de crista, seis perfis de expansão, seções locais e seis
  acabamentos de borda. Recorte, musculatura e borda alteram geometria/exportação;
  copiar entre eixos não cria vínculo. O modo legado continua com a mesma forma.
  Check, build, 45 testes, UI geral e fluxo de caixas/fenders passaram. Este último
  foi executado também no sedã salvo do Valnez, sem modificar o arquivo original;
  cobre pontos, gesto/undo/redo, cópia, persistência, recuperação e GLB.
  Prévia conferida por capturas em 3D/reflexos e lateral; validação do Valnez pendente.
  Limites desta etapa e controles futuros estão em `docs/decisoes.md`.

- Correção dos fechamentos após editar junções da Greenhouse em XYZ: o perfil
  superior agora acompanha o mesmo arco usado pela tampa. O estudo do sedã
  reproduzia um salto de aproximadamente 86 mm na primeira faixa, causando uma
  dobra visível. Regressão cobre frente/traseira e recortes ligados/desligados;
  40 testes, check, build e teste de interface passaram. Conferência visual local
  feita no estudo salvo; falta a validação do Valnez.

- Repositório `caetech-bodyworks`, base commit `720a8c6`; o Geometry Lab 0.6 está em
  alterações locais não commitadas. A interface, a malha e o exportador continuam sendo
  um protótipo exploratório, sem gate de compatibilidade aprovado.
- F0 está parcial. O ambiente Linux e as versões locais foram registrados; a auditoria do
  CCC e das fontes do SDK e a identificação da versão-alvo continuam abertas.
- F1 e F2 não foram aprovadas. Não há importação de body demonstrada no jogo nesta etapa.
- Prioridade atual por orientação de Valnez: continuar o builder em paralelo ao download do
  SDK, sem alegar compatibilidade. A janela desktop fica fechada para não cobrir o terminal.
- As três camadas do builder estão implementadas como base inicial integrada: Macro
  (volumes contínuos e layout), Meso (loops com IDs estáveis) e Micro (pontos, tensão e vincos).
  Isso não promove F1 nem comprova curvas de produção, auto-interseção ou compatibilidade SDK.

## Inventário reproduzível

- Host: CachyOS, Linux x86_64, kernel `6.18.60-2-cachyos-lts`; Node `26.13.1`; npm `12.2.2`.
- Bodyworks: Electron `45.5.0`, React `18.3.1`, Three.js `0.187.0`, TypeScript `7.0.2`,
  Vite `8.4.0`, Mothership DS `2.0.0`; `npm ls --depth=0` concluiu sem dependências
  ausentes.
- O protótipo guarda autoria em milímetros, mas calcula/renderiza malha derivada em
  `Float32Array`; hoje combina geração, topologia simplificada e tesselação em módulos
  do core. Não possui grafo de dependências nem referências semânticas de superfície.
- Convenção existente: X longitudinal com frente em -X, Y vertical, Z lateral; origem no
  centro do comprimento. A proposta V0.16 é X positivo para frente, Y positivo para
  esquerda, Z para cima, origem no centro do eixo dianteiro, mão direita, milímetros e
  ângulos em radianos. A proposta permanece não verificada; não migrar arquivos sem ADR,
  provas de simetria/ida e volta e verificação do adapter.
- Automation instalado via Steam: app `293760`, build `25030173`, em
  `~/.local/share/Steam/steamapps/common/Automation`. A pasta contém `UE427/Engine` e
  `UE427/AutomationGame`; a busca nessa instalação não encontrou `.uproject`, diretório
  `WorkshopTool` ou diretório de SDK. Isso não prova ausência em outros locais da máquina.
- Blender local: `4.5.17 LTS` em `~/.local/opt/blender-4.5.17-linux-x64/blender`.
  A ida e volta GLB→FBX→Blender já verificada só cobre uma malha estática e não prova
  importação, rig, UVs de produção ou cooking do Automation.
- CCC: fonte em `~/Projetos/ps-tech-toolkit`, commit `982914e`, árvore limpa na inspeção.
  `builder/index.html` hospeda uma interface React dentro do editor HTML existente;
  `builder/build.cjs` usa esbuild e resolve React/Mothership DS do clone vizinho
  `~/Projetos/mothership-ds` (commit `287e360`, versão `2.0.0`). O Bodyworks consome um
  snapshot vendorizado. Auditoria de padrões reutilizáveis e limites do CCC ainda parcial.
- Windows não foi verificado neste host. Não há evidência de compatibilidade cruzada.

## Divergências e riscos abertos

1. Eixos e origem diferem da proposta interna V0.16; o formato `.caebody`, mesh, câmera,
   arcos e adaptador FBX dependem da convenção atual.
2. A proposta separa kernel, topologia, tesselação e adapters. O protótipo atual não tem
   essas fronteiras completas e sela a malha de carroceria sem classificar aberturas
   semânticas.
3. SDK e versão-alvo não estão identificados. Uma prova no Blender não substitui o F2.
4. O uso de CCC precisa se limitar a padrões de interação e componentes demonstráveis;
   ele não oferece um kernel de carroceria reutilizável.
5. A duplicação de loops 0.5 ainda precisa de validação manual. A janela da
   prévia foi fechada a pedido de Valnez e não deve ser reaberta sem novo pedido.

## Verificações recentes

- `npm run check`: passou após as últimas alterações locais.
- `npm run build`: passou após a duplicação de loops.
- `npm run check`: passou após a implementação local das camadas Macro/Meso/Micro.
- `npm run build`: ainda precisa ser executado para a versão 0.6.
- Testes de jogo/SDK e Windows: pendentes. Valnez confirmou a edição visual 0.4; a
  duplicação 0.5 ainda aguarda validação manual.
- Edição visual: Valnez confirmou o funcionamento dos manipuladores. Eles expõem
  parâmetro, valor e unidade; setas repetidas acumulam em uma transação de histórico.
- Duplicação de loop: a cópia preserva o perfil, recebe ID próprio e ocupa o ponto médio
  do intervalo adjacente. O comando aceita extremidades e respeita o espaçamento mínimo.
- Macro: escolher a arquitetura aplica limites da cabine e proporções-base que mudam a
  carroceria; escalas dos volumes frontal, cabine e traseiro seguem editáveis e deformam a
  mesma superfície com transições longitudinais.
- Os presets agora geram perfis de teto distintos para monovolume, hatchback, dois volumes
  e meio e três volumes; o ombro é limitado à faixa válida do perfil. A seleção anterior
  podia violar o vão mínimo e provocar erro na atualização da interface.
- Meso: loops mantêm identidade própria, seleção, inserção/duplicação e interpolação.
- Micro: seis pontos de perfil editam deslocamentos simétricos; tensão curva segmentos e
  vincos mantêm arestas. Os controles são interpolados entre loops e salvos no V3.
- Seis linhas longitudinais de design acompanham esses pontos sobre a superfície e podem
  ser ocultadas na viewport; são parte do loft editável, não anotações soltas.
- `.caebody` V3 migra V1/V2 com controles neutros, preservando a geometria antiga.

## Retomada

Completar F0 com fontes oficiais da versão-alvo, inventário do Workshop Tool/SDK e uma
revisão focada dos padrões de seleção, inspetor, gizmos, atalhos e feedback no CCC. Depois,
redigir uma ADR para convenção de coordenadas/origem com provas propostas, sem alterar o
schema ou adaptar projetos existentes até a decisão. Consulte `ROADMAP.md` e
`docs/decisoes.md`.

## Character Lines · implementação inicial

Micro → Linhas de design permite adicionar/excluir/ativar Character Lines independentes e editar altura dos pontos por arraste, relevo/rebaixo, largura de influência e continuidade. São persistidas no projeto; linhas anteriores não são reinterpretadas como Character Lines. Beltline foi recolocada na base do greenhouse. Check, build e os 12 testes existentes passaram; interação visual não foi validada nesta alteração.

## Refinamento Bézier e densidade

- Editor comum para perfis, design lines e Character Lines, com alças reais, slider limitado e seleção conjunta.
- Aumento da densidade preserva a curva; redução pode simplificar detalhes. Pontos novos não criam loops adicionais.
- Check/build passaram. Os 14 testes de core/arquivos/ponte passaram fora do sandbox; a falha de logs da ponte só se reproduziu no sandbox. Dois testes novos cobrem subdivisão, persistência e deformação. Fluxo headless específico confirma densidade e arraste múltiplo; teste geral de UI passou (edição, histórico, recuperação, arquivos, GLB e câmeras).

## Interfaces Macro e Meso com Bézier

Macro ganhou envelopes por volume (altura/largura), Meso ganhou transições entre loops (altura/largura/ombro), ambos compostos sobre o mesmo loft editável com preservação de Micro. Editor compartilhado com modificadores temporários Alt, Shift e Ctrl/Command, retração de alça por Ctrl+clique e cancelamento por Escape. Check/build e 15 testes de núcleo, arquivos e ponte passaram; testes headless de composição visual e modificadores cobrem as interfaces sem abrir janela desktop.

## Geometry Lab 0.7 · canvas de autoria

Macro, Meso e Micro agora têm pontos e alças diretamente na viewport, gizmo por eixo, seleção múltipla, densidade e ativação de Bézier por ponto/linha. Os editores laterais de curva foram retirados do fluxo ativo. As guias e a malha usam a mesma deformação de Character Lines; a superfície do perfil também participa das guias. As alças longitudinais persistem sua posição no eixo da curva.

Check/build passaram; 19 testes de núcleo/arquivos/ponte e o fluxo geral de UI passaram. Teste headless do canvas confirmou as três camadas, seleção múltipla, Bézier livre, retração, densidade, undo e cancelamento. Capturas revisadas em `test-results/canvas-design-lines.png` e `test-results/canvas-profile.png`. Checagem adicional passou: arraste pelo eixo Y do gizmo e edição direta de Character Lines. A janela desktop permaneceu fechada.

## Ajuste de interação · pontos individuais e braços Bézier

Clique/arraste comum isola o ponto mesmo após selecionar a linha. Shift mantém a seleção múltipla; o gizmo move o conjunto. Braços Bézier contínuos usam a tangente da forma-base em vez de seguir sua curvatura; o deslocamento decorativo das alças foi removido. Alt continua liberando os lados. A alça vinculada também acompanha a componente lateral.

Check, build, 19 testes existentes, regressão adicional de arraste da alça, teste headless específico do canvas e teste geral de UI passaram. A regressão de UI verifica isolamento após seleção múltipla e movimento conjunto pelo gizmo. Testes da ponte e UI exigiram execução fora do sandbox. Validação visual pelo Valnez pendente; janela desktop não foi aberta.

## Continuidade do roteiro · validação e provas de composição

Valnez validou o movimento individual dos pontos e das alças. Isso não valida toda a
interface Macro; a composição por segmentos foi discutida, mas não aprovada como próxima
implementação. Ao abrir futuras prévias para validação, iniciar com modelo básico resetado.
Essa preferência de abertura não autoriza apagar projetos salvos.

Adicionada prova geométrica de edições combinadas Macro/Meso/Micro (pontos e alças,
deslocamentos positivos e negativos): fechamento/manifold, ausência de faces degeneradas,
simetria, orientação entre faces e regeneração idêntica após salvar/reabrir. O arquivo de
testes do canvas passou. Não prova ausência de auto-interseções nem aprova o gate F1.

F0: wiki oficial consultada em 02/12/2026 confirma SDK no Steam Tools como
“Automation - Car Company Tycoon Workshop Tool”, projeto AutomationGame.uproject e UE4
4.27. Jogo instalado não equivale ao SDK. Buscas em Downloads, Games, Unreal Projects e
biblioteca Steam local não encontraram esse projeto do SDK; a localização foi perguntada
ao Valnez. O projeto Unreal encontrado foi GameAnimationSample, sem prova de relação com
o SDK. Não houve instalação ou abertura da prévia.
Fontes: https://wiki.automationgame.com/index.php?title=Modding e
https://wiki.automationgame.com/index.php?title=Car_Body_Mods . Contrato ainda precisa ser
conferido na versão efetivamente instalada do SDK.

## Builder independente · consolidação das curvas

Prioridade revista pelo Valnez: continuar o builder mesmo sem integração com Automation;
SDK/F2 ficam para depois. ROADMAP atualizado, sem aprovar gates geométricos pendentes.

Corrigida interpolação de perfis com parametrização igual: mistura diretamente controles
e mantém extensões longitudinais, preservando a curva em vez de aproximá-la por tangentes.
Curva ausente é deslocamento zero na parametrização da outra. Parametrizações diferentes
ainda usam aproximação; não há garantia geral de preservação exata nessa situação.

Redução de densidade limita os controles reconstruídos à faixa de valores e ao intervalo
longitudinal dos vizinhos. Isso evita erro de projeto após reduzir curvas editadas; reduzir
continua sendo simplificação e pode perder detalhe. Regressões cobrem interpolação exata,
curva neutra e redução após edições de valores/extensões.

`npm run preview` inicia Electron com armazenamento temporário separado, para começar no
modelo básico sem restaurar a sessão normal. `npm start` mantém recuperação existente.
Comando registrado em CLAUDE.md e README. A nova abertura nativa ainda não foi validada;
nenhuma janela foi aberta nesta etapa.

Check/build, 23 testes, UI geral e fluxo headless do canvas passaram. Próxima evolução de
produto: composição Macro por segmentos, com definição de seus limites e interação antes
de mudar o schema; estabilidade geométrica continua em validação.

## Seletores flutuantes junto à carroceria

Volumes Frontal/Cabine/Traseiro agora são botões flutuantes acima da carroceria, com
estado ativo destacado. Camadas Macro/Meso/Micro e modos Micro foram movidos para a
viewport; Altura/Largura/Ombro e linhas estruturais aparecem abaixo do modelo. A seleção
mantém os ângulos de câmera pertinentes. Valores, arquitetura e operações continuam no
inspetor; o volume ativo também é identificado no painel lateral.

Check/build, 23 testes, UI geral e canvas passaram. Regressão verifica seleção dos três
volumes, sincronização com o inspetor, câmera superior ao escolher largura e autoria
inalterada pela navegação. Capturas inspecionadas em 1480×1000 e 1024×768. Nenhuma nova
janela desktop aberta; validação manual dessa interação pelo Valnez pendente.

## Prioridade · fechamentos curvos e permanência da câmera

Antes de ampliar o Macro, Valnez priorizou fechar visualmente frente e traseira usando
arcos entre as design lines simétricas. A malha anterior já tinha tampas planas; as guias
apareciam somente de um lado, terminando nas extremidades.

Novos estudos têm tampas em faixas curvas, compartilhando os vértices de borda com as
laterais e o piso. Greenhouse, Beltline, Shoulder line, Rocker e Assoalho ligam os dois
lados com arcos e delimitam essas faixas. Em Micro → Linhas de design → Estrutura, os
campos Arco frontal/traseiro ajustam o avanço da linha ativa (0–400 mm); 0 é plano. O
avanço é adicional ao comprimento-base. As guias fecham o contorno dos dois lados.
O centro do teto permanece no plano de simetria. Não há edição por alças dos arcos nesta
etapa; seu formato transversal é parabólico, com avanço ajustável no inspetor.

Contrato opcional V3: endCaps.front/rear guarda avanços por ProfilePointId. Ausência
mantém a geometria plana anterior. Autoria é salva, reaberta e desfeita pelo mesmo fluxo.
Fechamentos usam material externo existente; sem nova dependência ou mudança de eixos.

Escolher uma vista ou orbitar/aproximar/mover manualmente ativa Manter câmera. Trocar
linha, camada ou volume preserva a câmera; desativar o botão reabilita sugestões de vista.
Atualização da cena e da projeção SVG sincronizadas antes da pintura para evitar pontos
momentaneamente projetados na câmera anterior.

Check/build, 25 testes, UI geral e canvas passaram. Provas cobrem arcos amostrados na
superfície, fechamento com/sem caixas de roda, limites plano/400 mm, persistência,
compatibilidade de arquivos sem o campo, simetria e orientação nas edições compostas.
UI cobre permanência da vista ao trocar linhas e alteração/undo do arco. Capturas
curved-ends-3d.png e curved-ends-front.png inspecionadas com modelo resetado. Validação
manual pelo Valnez pendente. Nenhuma nova janela desktop foi aberta.

## Correção do modelo de interação · design lines como loops

Valnez esclareceu que os arcos devem ser continuações editáveis das próprias linhas,
formando loops ao redor da carroceria, em vez de controles separados de avanço.

Greenhouse, Beltline, Shoulder line, Rocker e Assoalho agora expõem lateral positiva,
traseira, lateral espelhada e frente no mesmo editor. As junções compartilham os pontos
laterais; os trechos de extremidade têm seus próprios nós e alças Bézier. A edição das
laterais vale nos dois lados; nós/alças das extremidades são espelhados transversalmente.
Selecionar linha atua no loop, sem contar duas vezes os nós de junção. Silhouette continua
como linha central, pois não possui contraparte lateral separada.

Campo opcional V3 endBezier persiste os controles transversais por linha/extremidade,
como deslocamentos sobre a forma anterior. Ausência mantém a geometria anterior;
endCaps continua sendo a base legada, sem controles separados no inspetor. A malha e as
guias avaliam os mesmos campos. Os trechos unem-se em posição; continuidade tangente
entre lateral e extremidade ainda depende das alças, sem alinhamento automático na junção.

A vista superior recebeu margem para que as extremidades permaneçam dentro da área de
edição. Pontos sobrepostos da lateral espelhada não interceptam os da lateral visível.
A edição dos novos trechos foi verificada com arraste, alças livres, espelhamento, undo,
persistência, densidade e fechamento da superfície. Validação manual pendente; prévia
não foi aberta nesta etapa.

Verificação final dos loops: check/build, conjunto de 26 testes e fluxos headless geral e
de curvas passaram. A regressão de UI edita um nó frontal, desfaz e arrasta sua alça com
Alt, conferindo a alça simétrica. Prova de núcleo confere junções, presença dos trechos
editados na malha, lado oposto, salvar/reabrir e aumento/redução de densidade. Captura 3D
com o loop do modelo básico inspecionada após os ajustes.

## Refinamento · arraste guiado e proteções locais da forma

Valnez pediu edição mais intuitiva e dificuldade maior para criar aberrações. Sem promover
o modelo paramétrico atual a curvas 3D livres, o arraste comum de pontos agora escolhe um
eixo pela direção inicial do mouse e o mantém até soltar. O eixo é indicado no canvas;
o gizmo continua explícito. Guiar arraste por um eixo inicia ligado e pode ser desmarcado.
Shift continua restringindo o movimento enquanto pressionado. Alças conservam arraste no
plano, modo alinhado/independente e Alt temporário.

Novo módulo puro edit-constraints.ts aplica limites de autoria por amostragem: separação
vertical de linhas, largura mínima/centro, distância ao piso, variação longitudinal,
fechamentos e comprimento de alça em relação aos vizinhos. Uma busca fracionária limita o
delta antes de atravessar a região admissível, em vez de salvar o valor extremo e produzir
erro. Limite da forma é informado durante/depois do gesto. Projeto já fora dos limites
pode receber alterações que não aumentem a penalidade; não há correção automática de
arquivos antigos. Limites são locais e não provam ausência geral de auto-interseções.
As proteções são aplicadas aos comandos de pontos/alças do canvas, sem reescrever os
controles paramétricos de todo o editor nesta etapa.

Check/build, 28 testes e UI geral/canvas passaram. Regressões verificam contenção de
movimento extremo, alças longas, geometria fechada e arraste que permanece no eixo Y mesmo
quando o mouse muda de direção. A edição pequena anterior continua preservada. Nenhuma
prévia desktop aberta; experiência manual aguarda validação do Valnez.

## Correção · silhueta encontra o centro dos arcos da Greenhouse

A borda superior do fechamento passa a ser o próprio arco da Greenhouse. O gerador não
cria mais a faixa entre o centro do teto na seção extrema e o centro desse arco. Os
vértices dessa borda são reutilizados pela lateral/teto e pelo fechamento, com transição
suave nos 12% finais de cada extremidade. A região central do teto não é alterada.

surfaceProfilePoint é a avaliação comum para malha, perfis e guias. Ponta da Silhouette,
centro do arco da Greenhouse e vértice da malha coincidem na frente e na traseira.
Mover a ponta da silhueta encaminha a edição para o nó central correspondente da Greenhouse;
o perfil extremo também usa essa junção. A linha auxiliar de silhueta deixou de receber
um deslocamento vertical decorativo. Sem novo campo de arquivo ou mudança de eixos.

Check/build, 29 testes e UI geral/canvas passaram. Regressão cobre coincidência das duas
extremidades, um único vértice na junção, edição por ambas as linhas, persistência,
fechamento com/sem caixas de roda e preservação do meio do teto. Prévia desktop não foi
aberta nesta etapa; validação manual permanece pendente.

## Correção · as alças definem o trecho final

Reproduzido o erro com duas alças colineares e desvio residual de 4,654442646953289 mm.
A avaliação anterior somava a curva de deslocamento à curvatura inteira da base, embora
as alças desenhadas representassem os controles tangenciais. O novo avaliador usa os
quatro controles físicos do trecho. Malha, guias e alças compartilham essa interpretação.

Campo opcional basis=physical em BezierCurve e correção axial por nó permitem avaliação
espacial e subdivisão por De Casteljau preservando o trecho final, inclusive sobre uma
base não linear. Arquivos sem a marca preservam a leitura anterior; editar uma alça de
linha estrutural, perfil ou arco ativa a interpretação física daquela curva. Macro/Meso
continuam com seus campos de envelope; esta alteração não os declara curvas 3D livres.
A correção é aplicada uma vez nos pontos de seção, antes do recorte das caixas de roda.

Regressões cobrem Beltline, Shoulder, Greenhouse, Silhouette, perfil com tensão e arco
frontal. Com alças colineares, desvio medido da ordem de 1e-12 mm; após densidade continua
abaixo de 1e-6 mm. Incluem salvar/reabrir, densidade, fechamento, simetria e vértices da
malha na reta. Check/build e conjunto de 31 testes passaram, junto da UI geral e canvas.
Validação manual pendente; nenhuma prévia desktop aberta.

## Sequência acordada · camadas, tratamento de linhas e hatchback

Após as correções de design lines, Valnez pediu consolidar as responsabilidades das três
camadas conforme o projeto, refinar o comportamento e validar com body hatchback moderno.
A revisão funcional aprovada V0.10 (página PDF 115 do cumulativo V0.16) coloca loops e
greenhouse no Macro, superfícies/caráter no Meso e detalhamento/acabamento no Micro.
Isso atualiza a distribuição inicial das páginas 7/83; pontos/Bézier são interação comum.

O campo proposto Tratamento da transição (Marcada/Arredondada/Integrada) tem respaldo no
Surface Tension Editor e em Surface Transition, página PDF 111 (G0/Sharp, G1/Smooth,
G2/Flowing). G2 exige medição de curvatura e não está implementado por esta correção.
ROADMAP e glossário atualizados; a reorganização das camadas e os tratamentos ainda não
foram implementados. O hatchback de validação será criado na etapa correspondente.

Conferência final da correção física: a regressão headless alinhou as alças pelo mouse e
verificou desvio visual inferior a 0,1 pixel no trecho. Captura straight-design-line.png
inspecionada. Verificação adicional manteve a Silhouette no plano de simetria após edição,
densidade e reabertura. A reorganização das camadas, os tratamentos e o hatchback continuam
como próximas etapas do ROADMAP, sem declaração de implementação nesta entrega.

## 0.8 · camadas reposicionadas, tratamentos e body de validação

Pedido explícito: não descartar funções fora do escopo; reposicioná-las onde cabem.
Macro recebeu Volumes, Seções e Silhueta/cabine. Meso recebeu Linhas de design (incluindo
Character Lines), Transições, Perfis de superfície e Arcos de roda. Micro mantém Refino
do perfil e ganhou Tratamento de linhas. Controles de arquivos, recuperação, histórico,
câmera, Bézier, densidade e exportações foram preservados. A árvore mantém proporções e
operações de seção compartilhadas e um atalho para os arcos de roda no Meso.

surfaceTreatments é um campo opcional V3 por ProfilePointId; não altera nem apaga os
profileControls existentes. Marcada mantém mudança de direção; Arredondada usa tangentes
compartilhadas em interpolação cúbica; Integrada usa Hermite quíntica e segunda derivada
nula no nó tratado. A largura é uma extensão de influência, não um fillet circular com
raio exato. Testes numéricos verificam tangência e redução do salto de curvatura no perfil
transversal. Não se declara G2 global sob todos os modificadores/fechamentos.

O seletor Usar refino local do perfil remove somente o override de tratamento. Parametria
anterior fica intacta. Testes exercitam os três estados em todas as seis linhas, comparação
da malha, persistência e retorno à geometria anterior. A marcação geométrica não implica
normais duras independentes por região nesta versão.

createHatchbackProject, botão Hatchback e examples/hatchback-moderno.caebody oferecem um
estudo compacto de dois volumes. Novo e npm run preview mantêm a inicialização básica.
Não foram geradas portas ou janelas de produção; sua localização futura está registrada.

O inventário no ROADMAP preserva segmentos livres no Macro, escultura/spoilers no Meso,
painéis/vidros/portas/recortes/fillets no Micro, ferramentas de inteligência e produção
como transversais e SDK como adapter adiado. Nenhuma dessas capacidades foi declarada
implementada só por ganhar destino. A revisão não removeu os marcos F0–F7 existentes.

Check/build e 34 testes passaram; a ponte de exportação exigiu repetir o conjunto fora do
sandbox. O teste geral de UI e o fluxo de curvas verificaram as ferramentas reposicionadas.
Validação manual pendente; nenhuma nova janela desktop aberta.

## Retomada · validação integrada da versão 0.8

Check, 34 testes, build, UI geral, curvas/canvas e fluxo de camadas do hatchback passaram.
A ponte exigiu execução fora do sandbox. O fluxo do hatchback ganhou prova de desfazer e
refazer a largura da transição e de preservar toda a autoria ao alternar Macro/Meso/Micro.
Também confirmou os três tratamentos, refino local preservado, arquivo e recuperação.
README agora lista os comandos de curvas e camadas. Captura compacta em 1024×768
inspecionada: controles flutuantes se sobrepõem parcialmente ao modelo; usabilidade e
forma final ainda exigem validação manual pelo Valnez. Nenhuma janela desktop aberta,
nenhum gate geométrico ou de SDK promovido.

## Silhueta · controle do perfil superior

Pedido do Valnez: definir o perfil da carroceria pela linha de silhueta. Editar seus pontos
agora ativa basis=physical, como já acontecia nas alças, removendo a soma da curvatura do
preset entre controles. Corrigida a propagação da componente física da silhueta para a
borda do teto, respeitando a influência transversal (0/50/100% testados). Antes, essa
componente podia ficar concentrada no centro. A cintura continua independente e as
proteções contra cruzamentos permanecem; não é autoria livre de todo o contorno inferior.

Check, build e 36 testes passaram; UI geral, canvas e camadas do hatchback passaram.
Regressão de mouse cobre baixar o ponto da silhueta, ativação física e desfazer/refazer.
Captura silhouette-profile.png inspecionada. Não houve abertura de janela desktop;
validação manual da força e previsibilidade da edição ainda cabe ao Valnez.

## Overhang dianteiro e traseiro

Controles independentes em Proporções · Macro, precisão de 1 mm. Cada um recalcula o
comprimento mantendo entre-eixos e o overhang oposto. Os planos extremos acompanham o
novo comprimento, com redistribuição proporcional das seções/curvas; não é translação
rígida exclusiva da seção extrema. Fechamentos continuam com avanço adicional.

frontOverhang opcional V3; ausência preserva o modelo simétrico anterior. Posições de
rodas e recortes agora compartilham o cálculo de eixos assimétricos, sem mudar a origem.
Validação cobre limites, persistência, malha fechada e recortes nos eixos, além de
salvar/reabrir, recuperação e desfazer/refazer no fluxo headless do hatchback.

Check, build, 37 testes, UI geral e fluxo de camadas passaram. Captura 1024×768
inspecionada com os dois campos. A janela desktop existente não foi fechada ou reaberta;
validação manual pelo Valnez pendente.

## Bases mais ricas e alcance das junções laterais

Pedido do Valnez: mais liberdade na dianteira, bases de tipologia/época como ponto de
partida e movimento dos encontros entre lateral e traseira. Adicionadas quatro bases em
Macro → Volumes → Base inicial: hatch contemporâneo, SUV contemporâneo, sedã
contemporâneo e hatch clássico. Cada uma fornece dimensões, overhangs, seções próprias
para nariz/capô/coluna A, cabine e traseira. Não há ID ou trava de preset no projeto.
A escolha na lista não modifica autoria; Iniciar com esta base inicia outro estudo pelo
fluxo de confirmação existente. Novo/Hatchback mantêm seus comportamentos anteriores.

Corrigida a edição longitudinal das pontas das linhas laterais: X antes era ignorado.
Agora usa o campo axial das curvas físicas V3, mantendo junção com arcos e espelhamento.
O ajuste local é adicional aos planos-base de overhang e não muda os eixos mecânicos.
Recortes de roda interpolam X e costuram junções T inclinadas, preservando fechamento.
Proteções locais contra cruzamentos continuam; não se declara liberdade ilimitada nem
prova geral de auto-interseção.

Check/build e 39 testes passaram; UI geral, camadas/bases e curvas/canvas passaram.
Regressão ampliada passou para cinco linhas, frente/traseira, avanço/recuo e recortes
ligados/desligados (40 combinações). Inclui persistência e fechamento. Fluxo com mouse
confirma iniciar as quatro bases, editar junção traseira e desfazer/refazer. Capturas das
quatro bases inspecionadas. Nenhuma janela desktop aberta ou encerrada nesta etapa;
validação manual das novas formas pelo Valnez pendente.

## Correção funcional · clique nas junções e prova nativa

Valnez relatou que a interface estava presente, mas precisava funcionar. Investigação
no Electron sem janela reproduziu um bloqueio de seleção: em vista lateral, um ponto
interno do arco traseiro sobrepunha a junção e interceptava o clique. Os testes anteriores
no navegador não reproduziam essa projeção. As junções laterais agora são desenhadas
sobre os pontos dos arcos, preservando a seleção do ponto esperado.

Adicionado test:native-modeling, com Electron headless, perfil e destinos temporários.
Confere quatro bases por exportações GLB distintas, seleção/arraste da junção alterando a
malha exportada, desfazer/refazer e salvar/reabrir por IPC real. Apenas os diálogos usam
respostas/destinos temporários; o fluxo de modelagem, arquivos e exportação é nativo.
O teste falhou antes da correção por interceptação de ponteiro e passou depois.

Check/build, 39 testes, UI geral, camadas/bases, curvas e prova nativa passaram. Nenhuma
janela foi aberta na tela do Valnez; seu estudo aberto não foi alterado. Essa correção
resolve o bloqueio reproduzido, não implementa as capacidades futuras do ROADMAP.

## Desempenho · curvas de roda e órbita

Valnez esclareceu que o lag ocorre apenas ao girar a câmera, sem arrastar pontos.
Removida regeneração repetida da referência de assentamento ao construir curvas de
fender: referência limitada à última forma do body, caminhos por snapshot/mesh e
cache geométrico durante a preparação. Microbenchmark local de amostragem repetida
caiu de aproximadamente 180 ms para 0,5 ms; isso não mede a órbita completa.

A navegação agora reduz temporariamente a resolução do raster a 0,7, restaurando
qualidade completa 120 ms após o fim da interação. Projeções usam dimensões já
registradas no layout, evitando leituras de dimensões DOM por ponto. Malha, curvas,
autoria e exportação mantêm sua resolução. Não representa prova de fluidez na GPU
usada pelo Valnez: órbita headless ainda apresentou tarefas longas, com redução
aproximada de 100–110 ms para 75–100 ms. Validação no desktop permanece pendente.

Check/build e UI geral passaram. Suítes de geometria/arquivos passaram; ponte falhou
no sandbox e passou isoladamente fora dele (4 testes). Fluxo de rodas passou com
órbita sem autoria, curvas sem reconstrução, pontos/alças, histórico, arquivo e GLB.
Nenhuma janela do usuário foi aberta, recarregada ou encerrada.


## 2026-12-05 · Registro do fluxo e das pendências de produto

Registradas em `docs/decisoes.md` as decisões do Valnez: Rascunho → Modelagem →
Finalização; início lateral por rodas/volumes com pneus dimensionais; quatro vistas
2D e orientação por passos; geração 3D; paintslots e FBX na saída.
`ROADMAP.md` recebe prioridade vigente e matriz de pendências comparada ao PDF
V0.16, com páginas e distinção entre recursos iniciais, refino e capacidades futuras.

Prioridade imediata: para-brisas, cortes de portas/separação de painéis e caixas de
roda. O fluxo guiado vem depois. Importador externo tem fixtures/rodas segundo
relato do Valnez e bodies em desenvolvimento; nenhuma compatibilidade nova foi
validada. Retorno ao rascunho e contrato do importador permanecem em aberto.
Alteração apenas documental; sem implementação, testes de software ou validação no jogo.


## 2026-12-05 · Mapa Wayfinder do Rascunho guiado

Escopo inicial aprovado registrado em docs/decisoes.md. Criado o mapa
.scratch/rascunho-guiado/map.md com sete tickets de decisão/preparação e dependências.
Primeira fronteira: verificar a base geométrica e os bloqueios do Rascunho.
Nenhum ticket resolvido na criação; prioridade vigente preservada. Nenhum código
de produto alterado ou teste de produto executado. Verificação documental feita
separadamente; mapa não é implementação nem prova de reconstrução multivista.


## 2026-12-05 · Descoberta do fluxo de Rascunho com Valnez

Registrada em docs/decisoes.md a experiência aprovada: referências combinadas,
calibração lateral, vãos sugeridos, curvas por passo, ordem das quatro vistas,
espelhamento, confirmação de alterações compartilhadas, validação de avanço,
superfícies propostas pelo app e conferência final com retorno às curvas.
Após confirmar Modelagem, Rascunho é apenas consultável; reinício preserva o estudo.
Mapa e comentários dos tickets atualizados sem declarar decisões técnicas resolvidas.
Próxima incerteza central: contrato curvas → seções → superfície e sua prova técnica.
Inspeção estática encontrou seções/espelhamento/curvas no núcleo; não houve teste
de geração multivista, alteração de produto ou repriorização do roteiro.


## 2026-12-05 · Correção de premissa do Wayfinder

Valnez confirmou que Rascunho usa tipos de linha já presentes em Modelagem.
Corrigidos mapa e ticket de geração: reutilizar Project, ferramentas/linhas e gerador,
especificando sua integração guiada. A hipótese anterior de um reconstrutor multivista
novo deixa de orientar o esforço. Próximo ponto: inicialização dos parâmetros não
desenhados, mantendo o canvas inicial sem carroceria pronta visível.
Inspeção estática de canvasPaths/lineLabels; nenhum teste de produto executado.
