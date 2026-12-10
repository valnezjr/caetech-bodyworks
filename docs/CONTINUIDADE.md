# Passagem do projeto · 10/12/2026

## Publicação

Snapshot público publicado em 10/12/2026, commit `1802c51`, sob MIT:
https://github.com/valnezjr/caetech-bodyworks . O checklist abaixo documenta o processo;
a ausência de remoto/commit descrita no ponto de partida é o estado anterior à entrega.
Instalação em clone limpo ainda não foi validada.

## Ponto de partida

O autor está repassando o protótipo para amigos continuarem se quiserem, pois o
custo e a efetividade não atenderam ao objetivo. Não há compromisso de retomada,
suporte ou conclusão do roadmap. As prioridades históricas são contexto, não uma
obrigação dos novos colaboradores. A primeira decisão deve ser qual fluxo vale manter.

O HEAD local na preparação é `720a8c6` (30/11/2026). Não há remoto configurado nem
base publicada identificada. Há muitas alterações e arquivos novos desde esse commit;
**enviar somente o HEAD antigo perde o estado atual**. Código em andamento foi
preservado nesta preparação, sem correção funcional ou certificação adicional.

Processos de implementação e investigação, inclusive sem IA:
[DESENVOLVIMENTO.md](DESENVOLVIMENTO.md).

## Onde trabalhar

| Intenção | Entradas |
| --- | --- |
| Fluxo principal por regiões | src/ui/CarBodyEditor.tsx, src/core/assembly-model.ts |
| Seções e geometria anterior | src/ui/SectionEditor.tsx, src/core/project.ts, src/core/geometry.ts |
| Montagem modular experimental | src/ui/ModularBodyEditor.tsx, src/core/modular-body.ts, src/core/modular-mesh.ts |
| Persistência e histórico | src/core/project.ts, src/core/history.ts, electron/files.cjs |
| Agendamento e viewport | src/ui/useGeometry.ts, src/ui/geometry-job.ts, src/ui/scene.ts |
| Blender/FBX | electron/bridge.cjs, scripts/blender_bridge.py |

Detalhes e contratos em [ARCHITECTURE.md](../ARCHITECTURE.md). `.caebody` preserva
autoria em milímetros; GLB é derivado em metros. Não trocar eixos, origem ou formato
para seguir propostas históricas sem migração e evidência.

## Pendências prioritárias para quem assumir

- Reproduzir o fluxo principal com uma carroceria simples e decidir se serve ao objetivo.
- Estabelecer uma rodada inicial de testes na máquina de quem assume. PROGRESS.md
  registra falhas anteriores em refine-body e wheel-performance/window-loading;
  isso não prova que continuem idênticas em outro ambiente.
- Distinguir funcionalidades dos três editores antes de tentar unificá-las.
- Validar salvar/reabrir, histórico, recuperação e GLB em cada fluxo alterado.
- Só iniciar Automation/SDK quando houver versão-alvo, SDK e prova de importação.

## Fontes e dependências

O PDF cumulativo `Caetech_Bodyworks_v0.16.pdf`, mencionado no histórico, não está
incluído. Para retomar seus requisitos completos, solicitar uma cópia ao autor;
instalação e manutenção básica usam a documentação e o código locais.
Dotfiles, vault, instalação local do Blender e repositórios irmãos não são requisitos.
O snapshot necessário do DS já está em vendor; sua licença está dentro do tgz.
`.scratch/rascunho-guiado/` é planejamento preexistente referenciado nas decisões;
não representa o fluxo implementado nem deve ser executado como backlog obrigatório.

## Preparar o envio ao GitHub

1. Revisar `git status --short` e o diff. Incluir fontes, testes, exemplos, docs,
   skills, lockfile, vendor e planejamento histórico referenciado. Não incluir
   node_modules, dist, output, test-results, perfis locais ou credenciais.
2. Preservar LICENSE: o autor escolheu MIT em 10/12/2026, com os avisos de
   copyright de Valnez Júnior — Mothership Studios. Manter créditos e licenças das dependências.
3. Criar um commit revisado do conjunto atual. Não usar somente o commit antigo
   nem descartar alterações locais para limpar a árvore.
4. Criar/escolher o repositório e sua visibilidade, configurar o remoto e fazer push
   conforme autorização pública concedida em 10/12/2026. O resultado do envio
   deve ser conferido no início de PROGRESS.md.
5. Testar um clone novo seguindo o README e registrar os resultados e a plataforma.

O clone limpo ainda precisa ser validado; os checks executados nesta preparação
estão no início de PROGRESS.md. Não confundir documentação pronta com release pronta.
