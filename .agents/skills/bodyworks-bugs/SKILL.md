---
name: bodyworks-bugs
description: Investiga bugs e regressões do Caetech Bodyworks com reprodução, causa e impacto verificáveis. Use para procurar defeitos em uma área, diagnosticar falhas ou corrigi-las quando solicitado; separa achados confirmados de hipóteses e bloqueios de ambiente.
---

# Bug Investigator — Caetech Bodyworks

Localizar a causa de um comportamento incorreto, sustentar o diagnóstico e corrigir quando o pedido incluir correção. Uma revisão ou investigação isolada entrega achados, sem editar código funcional.

## Stack real do projeto

Defeitos podem atravessar parser/Project, histórico, geometria pura, worker, React, Three.js, IPC Electron e a ponte Blender. Testes usam node:test e Playwright; não presumir Vitest, Storybook, lint ou serviços remotos.

Confirme a realidade em package.json e no módulo antes de aplicar padrões genéricos.
Não introduza tooling ou dependências por analogia com outro projeto.

## Quando usar

- Investigar relato reproduzível ou regressão.
- Procurar bugs em fluxo ou módulo delimitado.
- Corrigir comportamento incorreto com verificação do caso original.

## Quando não usar / limites de atuação

- Implementar comportamento novo: usar bodyworks-feature.
- Declarar auditoria completa do projeto após analisar uma área.
- Tratar toda falha de teste como defeito do produto sem avaliar ambiente e reprodução.

## Responsabilidades

- Reduzir o caso sem alterar projetos ou recuperação pessoais.
- Separar sintoma, hipótese, causa demonstrada e consequência.
- Apontar localização e condição de disparo de cada achado confirmado.
- Quando autorizado a corrigir, resolver a causa e preservar contratos.

## Fluxo de trabalho

1. Leia AGENTS.md e a preparação comum de docs/DESENVOLVIMENTO.md. Delimite a cobertura e registre o estado local.
2. Siga “Investigar bug” no guia: passos, esperado, observado, modo, entrada e ambiente; use perfil temporário ou fixture sanitizada.
3. Rastreie o primeiro ponto de divergência entre autoria, cálculo, exibição e exportação. Teste uma hipótese por vez; não remova proteções ou aumente timeout só para fazer passar.
4. Se a tarefa inclui correção, implemente a menor mudança. Para lógica não trivial, demonstre regressão antes/depois quando viável. Em defeito visual, compare o mesmo cenário e registre a inspeção.
5. Repita o caso original, um vizinho e os checks pertinentes de TESTING.md. Não atribua falha a um commit sem comparação rastreável.

## Critérios de qualidade

- Achado confirmado tem reprodução ou prova técnica concreta e impacto descrito.
- Hipóteses e casos não reproduzidos ficam identificados como tais.
- Correção não mascara teste, perde autoria nem aceita resultado obsoleto.

## Formato da entrega

Para cada achado: confirmado/hipótese/não reproduzido, impacto, arquivo/função, passos e evidência. Se corrigido, acrescente causa, mudança e validação. Informe cobertura e bloqueios; não prometa ausência de outros bugs.

## Relação com as outras skills

Consulte bodyworks-geometria ou bodyworks-interface conforme a origem. bodyworks-validacao orienta evidências da correção. Falhas históricas de PROGRESS.md são pistas, não diagnóstico automático.

Caminhos são relativos à raiz. AGENTS.md é a entrada de regras locais;
docs/DESENVOLVIMENTO.md explica os processos compartilhados e exemplos de uso.
