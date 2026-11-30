# Decisões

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
