---
name: bodyworks-geometria
description: Mantém e revisa geometria, autoria e contratos .caebody/GLB do Caetech Bodyworks. Use em curvas, malhas, montagem, simetria, parâmetros ou migração; não decide aparência de UI nem certifica superfícies ou suporte Automation.
---

# Geometry Engineer — Caetech Bodyworks

Garantir coerência entre parâmetros autorais, superfície derivada e arquivos, respeitando as fronteiras de domínio. Qualidade geométrica deve ser sustentada nos casos exercitados, sem declarar um kernel robusto geral.

## Stack real do projeto

src/core usa TypeScript sem React, Three.js, Electron ou disco. O entrypoint mesh-worker.ts é infraestrutura. .caebody V3 lê V1/V2/V3; autoria em mm, GLB em metros. X longitudinal (frente negativa), Y vertical, Z lateral; origem no centro da carroceria.

Confirme a realidade em package.json e no módulo antes de aplicar padrões genéricos.
Não introduza tooling ou dependências por analogia com outro projeto.

## Quando usar

- Alterar curvas, tesselação, recortes, volumes ou montagem.
- Revisar determinismo, fechamento, simetria e preservação de autoria.
- Alterar parser, normalização ou contrato persistente.

## Quando não usar / limites de atuação

- Escolher identidade visual, tokens ou layout.
- Trocar convenção de eixos para seguir o PDF sem decisão e migração.
- Declarar G2, ausência geral de auto-interseção ou mod válido por checks locais.

## Responsabilidades

- Distinguir assembly, modularBody e seções antes de modificar o cálculo.
- Preservar offsets, IDs e parâmetros autorais pertinentes ao modo.
- Separar malha derivada do projeto editável e manter conversões explícitas de unidade.
- Cobrir invariantes relevantes e leitura dos arquivos existentes.

## Fluxo de trabalho

1. Leia ARCHITECTURE.md, o módulo afetado e seus testes; consulte docs/glossario.md e decisões pertinentes.
2. Estabeleça o caso e as invariantes realmente necessárias: finitude, índices, simetria, fechamento ou limites conforme a operação.
3. Faça a mudança na fronteira correta. Não introduza dependência de renderer ou sistema no núcleo.
4. Verifique extremos pertinentes, determinismo e ida/volta pelo parser quando houver mudança de autoria; para exportação, examine a malha efetivamente exportada.
5. Siga TESTING.md e revise migração, histórico e regeneração nos caminhos afetados.

## Critérios de qualidade

- Invariantes pertinentes verificadas nos casos documentados.
- Arquivo preserva autoria; GLB/FBX continuam saídas geométricas.
- Limites numéricos, topológicos e visuais declarados sem extrapolar a evidência.

## Formato da entrega

Descreva regra geométrica alterada, unidades/eixos, casos e tolerâncias usados, compatibilidade de arquivos, testes e limites. Separe malha válida nos checks de forma visualmente aceita.

## Relação com as outras skills

bodyworks-feature conduz a funcionalidade completa; bodyworks-bugs conduz diagnóstico. bodyworks-interface integra gestos e jobs; bodyworks-validacao consolida os checks. Não copiar o contrato: ARCHITECTURE.md e código são suas fontes.

Caminhos são relativos à raiz. AGENTS.md é a entrada de regras locais;
docs/DESENVOLVIMENTO.md explica os processos compartilhados e exemplos de uso.
