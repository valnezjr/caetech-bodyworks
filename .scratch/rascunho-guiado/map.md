# Rascunho guiado do Caetech Bodyworks

Label: wayfinder:map

## Destination

Definir uma especificação implementável do Rascunho: passos, curvas, validações,
medidas compartilhadas e geração 3D, incluindo quais pendências da carroceria o bloqueiam.
Mapa concluído quando não restarem decisões necessárias para preparar essa especificação.

## Notes

- Planejamento autorizado por Valnez em 2026-12-05; não implementar o fluxo neste esforço.
- Premissa corrigida: [autoria guiada das linhas existentes](../../docs/decisoes.md#2026-12-05--rascunho-como-autoria-guiada-das-linhas-existentes).
- Descoberta posterior: [experiência aprovada](../../docs/decisoes.md#2026-12-05--experiência-aprovada-para-o-rascunho-guiado).
- Escopo inicial aprovado em [decisões do projeto](../../docs/decisoes.md#2026-12-05--escopo-inicial-do-rascunho-guiado).
- Consultar AGENTS.md/CLAUDE.md; prioridade em ROADMAP.md, estado em PROGRESS.md,
  contratos em ARCHITECTURE.md e autoria em src/core/project.ts.
- Aplicar Wayfinder, grilling e domain-modeling; pt-BR e perguntas agrupadas por dependências.
- Tracker local: um arquivo por decisão em issues/; Type, Status, Assignee e Blocked by.
  Fronteira: tickets open, sem responsável e com todos os bloqueadores resolved, por número.
  Reclamar antes de trabalhar; resolução em comentário/Answer no ticket; mapa apenas indexa.
- Nenhum subagente: preferência explícita do usuário. A inspeção local é tarefa preparatória,
  sem pesquisa externa presumida e sem ramos de pesquisa.
- Há muitas alterações locais anteriores; preservar todas. Nenhum teste de produto executado
  para a criação deste mapa; leitura estática não certifica geração pelas quatro vistas.

## Decisions so far

Nenhum ticket técnico resolvido. Comportamentos aprovados estão na fonte canônica indicada nas Notes e resumidos nos comentários dos tickets pertinentes. A decomposição inicial foi prematura: conferir dependências e recorte na próxima investigação; não equivale a especificação pronta.

## Not yet specified

- Detalhes de inicialização de parâmetros não desenhados e de integração dos passos com as linhas existentes; não há gerador novo em escopo.
- Casos especiais de arquitetura da carroceria que ultrapassem os limites do núcleo atual;
  só especificar novos tickets se a inspeção e as decisões revelarem esses casos.

## Out of scope

- Gerador novo ou reconstrução multivista independente: reaproveitar linhas e geração atuais.
- Edição bidirecional do Rascunho após confirmação de Modelagem; consulta e reinício permanecem em escopo.
- Implementação do fluxo nesta sessão de planejamento.
- Vidros, portas e separação de painéis no resultado do Rascunho; pertencem a Modelagem.
- Desenho livre com conversão automática, interpretação de imagens e simulação veicular.
- Finalização, paintslots, contrato FBX/Automation e compatibilidade no jogo.
- Repriorizar silenciosamente o trabalho vigente de caixas de roda, vidros e painéis.
