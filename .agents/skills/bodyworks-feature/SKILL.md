---
name: bodyworks-feature
description: Projeta e implementa funcionalidades do Caetech Bodyworks com escopo e aceitação definidos, preservando autoria, histórico, arquivos e exportação. Use para comportamento novo ou extensão funcional; investigação de defeitos existentes pertence a bodyworks-bugs.
---

# Feature Architect — Caetech Bodyworks

Transformar um comportamento solicitado em uma fatia utilizável do editor, da definição de aceitação à implementação. Prioridades vêm do pedido vigente; esta skill não escolhe um novo roadmap por conta própria.

## Stack real do projeto

React 18 e TypeScript na interface, Three.js na viewport, Vite no build e Electron no desktop. O modelo Project e a geometria ficam em src/core. Há três caminhos de autoria: assembly por regiões, seções e modularBody experimental; confirme qual recebe a feature.

Confirme a realidade em package.json e no módulo antes de aplicar padrões genéricos.
Não introduza tooling ou dependências por analogia com outro projeto.

## Quando usar

- Criar um controle, operação ou comportamento novo no editor.
- Estender autoria, persistência ou exportação para uma necessidade concreta.

## Quando não usar / limites de atuação

- Investigar um defeito sem mudança funcional solicitada: usar bodyworks-bugs.
- Reescrever arquitetura, trocar kernel ou instalar tooling sem necessidade autorizada.
- Decidir licença, suporte a plataformas ou compatibilidade Automation.

## Responsabilidades

- Definir ação, resultado observável, escopo e critérios de aceitação.
- Rastrear o fluxo completo entre UI, Project, histórico, cálculo e saída.
- Preservar campos existentes, migrações e os modos não afetados.
- Entregar comportamento verificável, com documentação proporcional.

## Fluxo de trabalho

1. Leia AGENTS.md e a preparação comum de docs/DESENVOLVIMENTO.md; confira alterações locais e a área afetada.
2. Siga “Implementar feature” no guia. Confirme necessidade real e comportamento existente antes de criar uma abstração ou ferramenta nova.
3. Determine autoria e valores iniciais, parser, histórico e regeneração necessários. Uma alteração só visual não deve fingir mudar o modelo salvo.
4. Implemente a menor fatia completa. Reuse componentes do DS instalado; não altere o snapshot para acomodar o app.
5. Execute os checks e suítes pertinentes de TESTING.md. Revise a integração dos três modos apenas onde houver fronteira compartilhada.

## Critérios de qualidade

- Critérios de aceitação atendidos ou pendências explicitadas.
- Se houver autoria nova: salvar/reabrir, undo/redo e saídas pertinentes preservados.
- Sem alteração silenciosa de eixos, unidades, formato ou estudo existente.

## Formato da entrega

Informe comportamento entregue, arquivos principais, critérios atendidos, comandos/resultados e limitações. Indique separadamente inspeção visual e aceitação humana pendentes.

## Relação com as outras skills

bodyworks-geometria cobre invariantes e contratos; bodyworks-interface cobre interação e viewport; bodyworks-validacao confere a entrega. Consulte apenas a área necessária, sem exigir revisores ou agentes separados.

Caminhos são relativos à raiz. AGENTS.md é a entrada de regras locais;
docs/DESENVOLVIMENTO.md explica os processos compartilhados e exemplos de uso.
