# Caetech Bodyworks · Geometry Lab 0.3

Primeiro protótipo desktop de autoria de carrocerias paramétricas. Funciona localmente,
sem conta e sem serviços remotos. Referência de produto: `~/Downloads/Caetech_Bodyworks_v0.8.pdf`.

## Executar

Ambiente verificado: CachyOS, Node 26.13.1, npm 12.2.2, Electron 45.5.0.

```bash
cd ~/Projetos/caetech-bodyworks
npm ci
npx install-electron --no
npm run build
npm start
```

Na instalação inicial, o Electron baixa seu runtime. Depois, o app funciona offline.
Para desenvolver com recarga da interface: `npm run dev`.
Para uma prévia no navegador: `npm run dev:web` (abrir o endereço exibido no terminal).

## Experimentar

1. Selecione uma seção na lista ou clique em um dos contornos na viewport.
2. Arraste os dois pontos do perfil transversal à direita ou altere os controles numéricos.
3. Mude comprimento, entre-eixos e posição das seções. As extremidades permanecem fixas.
4. Teste as vistas 3D, lateral, superior e frontal e os modos Clay, Reflexos e Wireframe.
5. Insira uma seção entre duas existentes ou exclua uma seção interna.
6. Abra **Arcos de roda** na coluna esquerda para ativar os recortes e editar raio e profundidade. Desative as rodas de referência para inspecionar as aberturas.
7. Salve em `.caebody`, feche e reabra para continuar a edição. Exporte GLB para inspecionar a malha em outro editor.
8. No desktop, abra **Pacote 3D**, confirme a instalação do Blender e clique em **Gerar FBX e pacote**. Escolha uma pasta de destino; a aplicação cria uma subpasta nova.

Novos estudos iniciam com os quatro arcos ativos, vinculados ao entre-eixos. Arquivos V1
da primeira preview migram para V2 com arcos desativados, preservando a forma anterior.
Uma combinação de proporções incompatível suspende os recortes e exibe o motivo; a malha
base continua visível e editável, e a exportação é bloqueada até corrigir ou desativar os arcos.

Arraste para orbitar em 3D; botão direito para mover; rolagem para zoom.
Nas vistas ortográficas, o arraste move a câmera.
Atalhos: Ctrl+S salva, Ctrl+O abre, Ctrl+Z desfaz, Ctrl+Shift+Z ou Ctrl+Y refazem.
Em campos de texto, os atalhos de desfazer/refazer preservam a edição nativa do campo.

Arrastes são agrupados em uma operação do histórico. Existe recuperação automática local
da última sessão e uma cópia anterior. Essa recuperação não substitui salvar em arquivo.
No navegador, Salvar gera um download; no desktop, abre o diálogo nativo de destino.

## O que esta versão comprova

- Superfície contínua gerada por seções com IDs persistentes e simetria.
- Edição de proporções, teto, ombro, largura e posição longitudinal.
- Salvar e reabrir parâmetros, histórico reversível e recuperação local.
- Malha fechada com índices válidos, UVs de laboratório e exportação GLB em metros.
- Quatro caixas de roda com contorno circular, pernas verticais, retorno interno e profundidade ajustável; regeneração ao alterar proporções e entre-eixos.
- Viewport e operações de arquivo funcionando no Electron no ambiente Linux atual.

Ainda não há vidros, morphs, extração de painéis, integração com SDK ou cooking.
As rodas são apenas referências e não são exportadas.
Os arcos compartilham raio e profundidade entre eixos; os pneus de referência têm raio fixo de 330 mm.
As paredes internas usam material `Wheelwell` escuro para distinguir a profundidade na prévia e no GLB.
Ainda não há acabamento de borda com raio, flare ou avaliação de interferência dos pneus.
O retorno inferior permanece dentro do envelope original da carroceria.
O perfil transversal usa segmentos lineares e a interpolação longitudinal usa Hermite monotônica.
UVs atuais servem para inspeção; a costura e a parametrização exigidas pelo jogo não estão implementadas.
O validador não detecta auto-interseções nem certifica compatibilidade com o Automation.
As contagens e índices da malha derivada podem mudar ao regenerar arcos; correspondência
de vértices para morphs ainda não é um contrato implementado.
Windows e outras distribuições Linux ainda precisam de teste; não há instalador distribuível.

## Ponte Blender e FBX

A ponte detecta Blender no PATH e em instalações conhecidas, ou permite selecionar o
executável. A escolha fica nas preferências da máquina, separada do `.caebody`.
Esta máquina usa a cópia portátil oficial 4.5.17 LTS em
`~/.local/opt/blender-4.5.17-linux-x64/blender`, com SHA-256 conferido antes da extração.
O Blender não é redistribuído com o projeto.

O pacote contém `Body.glb`, `Body.fbx`, `project.caebody`, `manifest.json`, `report.json`
e `conversion.log`. A conversão roda em background, sem shell, com limite de dois
minutos e cancelamento. Arquivos intermediários ficam em uma pasta temporária;
falhas removem essa pasta, e somente a conversão verificada é promovida a pacote final.

O FBX é reimportado em uma cena limpa. O relatório compara triângulos, posições,
UVs por canto, atribuições de materiais e origem. A tolerância de posição é 0,01 mm;
a tolerância UV é 0,00001. O teste não certifica topologia, UV pelt ou funcionamento no jogo.
Os eixos do FBX são X lateral, Y longitudinal e Z vertical, com frente em -Y.
As coordenadas e os metadados de unidade são exportados em metros; a escala deve
ser novamente conferida na importação pelo SDK.

Exemplo verificado nesta máquina: `output/3d/Estudo 01-Bodyworks-261306fb/`.
O relatório mediu 9.308 triângulos preservados, erro máximo de posição de aproximadamente
0,000215 mm e erro UV zero após ida e volta. Esta saída é uma malha estática intermediária,
sem rigging nem preparação específica do Automation.

## Verificação

```bash
npm run check
npm test
npm run build
npx playwright install chromium
npm run test:ui
npm run test:desktop
```

Os testes de interface usam Chromium headless; os de desktop abrem uma janela temporária
do Electron com perfil isolado e arquivos em pasta temporária. Quando encontram Blender,
também executam a conversão e reimportação reais. Capturas e exemplos gerados
ficam em `test-results/` (ignorados no Git). A validação visual de uso pelo Valnez permanece necessária.

## Organização

`src/core/` contém projeto, geometria e histórico sem dependências gráficas ou nativas.
`src/ui/` contém React, viewport Three.js e perfil transversal. `electron/` contém o
adaptador de arquivos, com renderer isolado e IPC restrito aos diálogos e operações previstas.
O projeto guarda milímetros; a malha GLB usa metros. Eixos internos: X longitudinal,
Y vertical, Z lateral; a frente corresponde ao extremo X negativo.

O Mothership DS 2.0.0 é um snapshot local em `vendor/`, com sua licença MIT dentro do pacote.
Isso permite instalar sem depender do caminho de outro repositório. Não há alterações no DS.
Referências técnicas: [segurança no Electron](https://www.electronjs.org/docs/latest/tutorial/security),
[Three.js](https://threejs.org/docs/) e [Vite](https://vite.dev/guide/).

Próximo marco: fixar a versão-alvo de Automation/SDK e testar uma carroceria mínima
com UVs, materiais e aplicação de fixtures antes de ampliar o workspace.
