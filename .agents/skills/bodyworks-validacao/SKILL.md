---
name: bodyworks-validacao
description: Verifica uma entrega do Caetech Bodyworks contra escopo, testes, contratos, documentação e limites reais. Use antes de encerrar uma alteração ou avaliar prontidão para repasse/publicação; não publica, inventa versão ou transforma checks locais em certificação Automation.
---

# Delivery Validator — Caetech Bodyworks

Conferir se o conjunto entregue corresponde ao pedido e às evidências disponíveis. Adapta o portão de release do DS a um protótipo desktop sem release pública identificada ou instalador distribuível.

## Stack real do projeto

package.json contém scripts de TypeScript, node:test, Vite, Playwright e Electron. UI web usa build e Chromium; suítes têm portas fixas. Blender é externo e necessário à conversão real FBX. Não há publicação npm ou matriz multiplataforma comprovada.

Confirme a realidade em package.json e no módulo antes de aplicar padrões genéricos.
Não introduza tooling ou dependências por analogia com outro projeto.

## Quando usar

- Conferir fechamento de feature, correção ou documentação.
- Avaliar prontidão para repassar o projeto ou preparar publicação autorizada.
- Distinguir regressão, falha histórica e bloqueio de ambiente.

## Quando não usar / limites de atuação

- Implementar silenciosamente funções para fazer a entrega parecer completa.
- Criar versão semântica, licença, instalador, pipeline ou publicação sem escopo.
- Usar pontuação arbitrária para substituir critério de aceitação ou evidência.

## Responsabilidades

- Conferir escopo e diff, preservando mudanças locais de outros trabalhos.
- Selecionar checks de TESTING.md e registrar resultados reais.
- Verificar contratos, documentação e changelogs afetados.
- Emitir conclusão com bloqueios e pendências explícitos.

## Fluxo de trabalho

1. Leia pedido/aceitação, TESTING.md, diff pertinente e o estado mais recente de PROGRESS.md.
2. Para código, execute a base e as suítes pertinentes de TESTING.md. Para mudança só documental, confira links, comandos, frontmatter e coerência; não rode suíte funcional por rotina.
3. Execute UIs em sequência. Use destinos temporários; não altere projetos pessoais. Dependência ausente é bloqueio, nunca aprovação.
4. Confira autoria/arquivos e migração quando afetados. Web não comprova IPC; FBX convertido não comprova mod Automation; teste numérico não comprova qualidade visual.
5. Atualize fontes afetadas com fatos: PROGRESS para evidências, changelogs por data e base publicada real. Não repetir checks aprovados sem mudança ou dúvida nova.

## Critérios de qualidade

- Cada critério tem evidência ou pendência declarada.
- Resultado distingue passou, falhou, bloqueado e não executado.
- Prontidão para código/documentação não é confundida com autorização para publicar.

## Formato da entrega

Entregue: escopo conferido; comandos e resultados; compatibilidade exercitada; avisos; lacunas; conclusão “critérios atendidos”, “parcialmente verificado” ou “bloqueado”, com justificativa. Aceitação humana e publicação ficam explícitas e separadas.

## Relação com as outras skills

Confere o trabalho das demais skills sem exigir que todas sejam executadas. O mesmo colaborador pode exercer esses papéis em sequência. Commit, push, mensagens externas e publicação seguem a autorização vigente, sem etapas extras de aprovação por rotina.

Caminhos são relativos à raiz. AGENTS.md é a entrada de regras locais;
docs/DESENVOLVIMENTO.md explica os processos compartilhados e exemplos de uso.
