# Decisões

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
