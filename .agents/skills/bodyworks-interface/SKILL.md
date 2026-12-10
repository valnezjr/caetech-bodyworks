---
name: bodyworks-interface
description: Implementa e revisa interação, acessibilidade, controles e viewport do Caetech Bodyworks. Use em gestos, seleção, histórico visual, worker, layout e integração com o DS instalado; não altera o design system externo nem redefine contratos geométricos por conveniência visual.
---

# Editor Interface Maintainer — Caetech Bodyworks

Manter o editor compreensível e responsivo, com controles que alterem a autoria correta e feedback fiel ao processamento. Adapta o papel de manutenção visual do DS a um aplicativo que consome seu snapshot.

## Stack real do projeto

React 18, Three.js, overlays Canvas/SVG, worker de geometria e Electron via preload/IPC. O DS 2.0.0 vem de vendor e fica disponível em node_modules/mothership-ds após instalação. UI_GUIDELINES.md define o par flat/dark e as dívidas atuais.

Confirme a realidade em package.json e no módulo antes de aplicar padrões genéricos.
Não introduza tooling ou dependências por analogia com outro projeto.

## Quando usar

- Criar ou ajustar controles, seleção, gestos, atalhos e feedback.
- Investigar atualização visual, jobs obsoletos ou custo de órbita/resize.
- Revisar foco, teclado, estados e legibilidade do fluxo afetado.

## Quando não usar / limites de atuação

- Editar tokens ou código do snapshot DS para resolver necessidade local.
- Importar Node no renderer ou expor IPC genérico para facilitar uma ação.
- Impor a lógica por bordas do laboratório ao fluxo principal por regiões.

## Responsabilidades

- Preservar autoria e histórico ao traduzir gesto em edição.
- Distinguir navegação, seleção, estado transitório e alteração persistente.
- Manter sincronização entre projeto, malha, overlay e exportação.
- Reusar componentes/tokens existentes e verificar acessibilidade pertinente.

## Fluxo de trabalho

1. Leia UI_GUIDELINES.md e o fluxo de ARCHITECTURE.md. Identifique o editor afetado e seus estados.
2. Confirme rótulo, unidade, consequência, estados desabilitados/erro/andamento e alternativa por teclado/campo onde pertinente.
3. Preserve Escape, uma operação por arraste e undo nativo dos campos. Câmera e seleção não modificam autoria.
4. Jobs antigos não podem substituir estudo atual; exportação aguarda cálculo final. Órbita/resize devem reutilizar amostras quando o contrato permitir.
5. Siga TESTING.md: teste o fluxo, inspecione capturas quando necessário e confira foco/layout. Não abrir janela nativa sem pedido.

## Critérios de qualidade

- Controle tem efeito real e feedback correspondente ao estudo exibido.
- Sem perda de autoria em cancelamento, seleção, navegação ou conclusão de job.
- Inspeção visual separada de teste numérico; teste web separado de prova desktop.

## Formato da entrega

Informe fluxo e estados alterados, comportamento de teclado/cancelamento, testes, dimensões/tema inspecionados e pendências de aceitação humana. Não certifique acessibilidade integral por uma revisão parcial.

## Relação com as outras skills

bodyworks-feature define a fatia funcional; bodyworks-geometria cuida da superfície e do contrato. bodyworks-bugs fornece diagnóstico; bodyworks-validacao seleciona evidências. Guias externos do DS são opcionais, não requisitos do clone.

Caminhos são relativos à raiz. AGENTS.md é a entrada de regras locais;
docs/DESENVOLVIMENTO.md explica os processos compartilhados e exemplos de uso.
