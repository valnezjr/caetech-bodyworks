# Processos de desenvolvimento

Guia para colaboradores e assistentes. Caminhos são relativos à raiz do repositório.
As skills em `.agents/skills/` encaminham para este processo; não substituem decisões
sobre produto nem concedem autorização para publicar.

## Organização das skills

Estrutura inspirada nas skills do Mothership DS: papel especializado, stack real,
quando usar/não usar, responsabilidades, fluxo, critérios de qualidade, formato da
entrega e relação com os demais papéis. O conteúdo é local e não exige o clone do DS.

| Skill Bodyworks | Referência de papel no DS | Adaptação ao aplicativo |
| --- | --- | --- |
| bodyworks-feature | component-architect | Feature completa entre autoria, UI, histórico e saída, em vez de componente de biblioteca. |
| bodyworks-bugs | senior-engineer | Diagnóstico com reprodução e correção quando solicitada, em vez de revisão técnica genérica. |
| bodyworks-geometria | senior-engineer | Engenharia de malhas, unidades, formato e invariantes do domínio automotivo. |
| bodyworks-interface | design-system-maintainer / composition-architect | Interação e coerência do editor consumidor do DS, sem alterar a biblioteca. |
| bodyworks-validacao | release-manager | Verificação de entrega e limites do protótipo, sem presumir SemVer ou publicação npm. |

A disciplina de documentação do papel documentation-curator aparece nas entregas
e nas fontes por assunto; não exige uma skill adicional para toda alteração.
Esses papéis podem ser exercidos pelo mesmo colaborador em sequência. Não implicam
subagentes, revisão de todas as áreas, aprovações adicionais ou dependência de IA.
Os processos abaixo são a fonte comum; as skills acrescentam critérios da especialidade.

## Escolher o processo

| Pedido | Processo | Skill |
| --- | --- | --- |
| Adicionar ou mudar um comportamento desejado | Implementar feature | bodyworks-feature |
| Descobrir por que algo falha ou revisar uma área em busca de defeitos | Investigar bug | bodyworks-bugs |
| Conferir uma entrega | Verificação em TESTING.md | bodyworks-validacao |

Antes de começar, leia AGENTS.md, confira `git status --short` e o diff pertinente.
Preserve trabalho local; não faça reset, limpeza, commit ou push por rotina.
Identifique o modo afetado: carroceria por regiões, seções ou montagem modular.
Consulte apenas arquitetura, decisões e módulos necessários. Falhas antigas em
PROGRESS.md são pistas, não prova do estado atual. Não exigir dotfiles ou PDF externo
para tarefas que o código e a documentação local já permitem resolver.

## Implementar feature

1. **Defina o comportamento.** Descreva usuário, ação e resultado observável, com
   um exemplo concreto. Delimite o que fica fora. Confira se já existe em outro modo
   e se a proposta conflita com contratos ou decisões vigentes. Pergunte somente se
   faltar uma decisão que bloqueie a implementação; registre suposições relevantes.
2. **Fixe a aceitação.** Liste poucos critérios verificáveis antes de editar:
   caminho principal, limite pertinente e erro/cancelamento quando aplicáveis.
   Se houver autoria nova, inclua desfazer/refazer, salvar/reabrir, recuperação e
   exportação pertinentes. Mudança visual precisa de inspeção visual separada.
3. **Localize o fluxo completo.** Siga controle/gesto → Project/histórico → cálculo
   → viewport/exportação. Determine quais fronteiras mudam; um controle novo não
   deve existir só na prévia se o resultado precisa ser persistido ou exportado.
4. **Implemente uma fatia utilizável.** Prefira a menor mudança que cumpra os
   critérios. Preserve modos e arquivos existentes. Dados novos precisam de valores
   iniciais, parser/normalização e compatibilidade apropriados; não trocar o formato
   ou os eixos silenciosamente. Registre decisão se houver mudança de contrato.
5. **Verifique comportamento.** Acrescente testes que demonstrem a regra ou risco
   novo quando necessários. Não espelhe a implementação nem crie testes para mera
   alteração textual. Execute a base e as suítes pertinentes de TESTING.md, em
   sequência para UIs com portas fixas. Reavalie os critérios de aceitação.
6. **Revise e entregue.** Confira o diff por perdas de autoria, escopo excedente,
   controles sem efeito, resultados assíncronos obsoletos e documentação contraditória.
   Atualize apenas as fontes afetadas. Informe comportamento entregue, checks reais,
   falhas/bloqueios e aceitação visual pendente, sem declarar produção ou SDK aprovados.

Uma feature está implementada quando os critérios acordados são atendidos e há
verificação pertinente. Se algo não pôde ser verificado, descreva a pendência;
não marque a entrega inteira como validada. Publicar é uma etapa separada.

## Investigar bug

1. **Delimite a busca.** Em um relato, obtenha ação, esperado, observado, modo,
   ambiente e arquivo de exemplo se necessário. Em uma busca aberta, escolha uma
   área ou fluxo e declare a cobertura; não prometa ausência de bugs no projeto todo.
   Comece por persistência/histórico, jobs, geometria ou IPC conforme o sintoma.
2. **Reproduza sem afetar estudos pessoais.** Use cópia sanitizada do arquivo,
   fixture existente ou projeto mínimo e perfil temporário. Anote passos, comando,
   entrada e resultado. Reduza parâmetros/operações até obter o menor caso útil.
   Não abrir janela nativa sem pedido; não apagar recuperação para facilitar o teste.
3. **Separe hipótese de evidência.** Registre o que foi observado. Siga os dados
   entre autoria, parser, histórico, worker, cena e exportação para localizar onde
   divergem. Compare entrada/saída e formule uma hipótese por vez. Timeout pode ser
   ambiente ou carga; não aumente limites nem remova asserções para esconder falha.
4. **Confirme a causa.** Um achado deve indicar arquivo/função, condição que o
   dispara, impacto e prova reproduzível. Referência histórica ou código suspeito
   sozinho é hipótese. Se não reproduzir, entregue os passos tentados e a informação
   que falta. Só atribua o defeito a um commit após comparação rastreável.
5. **Respeite o pedido.** Se foi solicitada apenas investigação, entregue os achados
   sem alterar código funcional. Se foi solicitada correção, faça a menor mudança
   que resolva a causa. Para lógica não trivial, use teste de regressão que falhe
   antes e passe depois, quando viável; para defeito visual, use comparação do mesmo
   caso e registre a inspeção, sem substituir o critério visual por números.
6. **Verifique a correção.** Repita o caso original, um caso vizinho e as suítes
   pertinentes de TESTING.md. Não remova proteção geométrica, migração ou teste válido
   só para aprovar. Confira que a correção não perde autoria ou aplica job obsoleto.
7. **Entregue evidências.** Separe confirmado, hipótese e não reproduzido. Para cada
   achado, informe impacto, localização, reprodução e resultado; se corrigido, explique
   a causa e a validação. Registre falhas não resolvidas no destino pertinente, sem
   criar backlog ou esforço novo por rotina. Não afirme que todos os bugs acabaram.

A investigação termina com diagnóstico sustentado ou um limite explícito do que
foi possível verificar. A correção termina com reprodução resolvida e regressões
pertinentes verificadas; bloqueio de ambiente não equivale a aprovação.

## Usar com ou sem IA

No Codex aberto na raiz do projeto, use a skill pelo nome. Exemplos de pedidos:

```text
$bodyworks-feature Implemente [comportamento] no editor por regiões.
Aceitação: [ação e resultado]. Preserve arquivos antigos e histórico.

$bodyworks-bugs Investigue por que [ação] causa [sintoma] neste fluxo.
Quero diagnóstico e evidências, sem alterar o código funcional.

$bodyworks-bugs Corrija [defeito reproduzível] e cubra a regressão pertinente.
```

Para procurar bugs sem relato específico:

```text
$bodyworks-bugs Revise salvar/reabrir e desfazer/refazer do editor por regiões.
Entregue achados confirmados, reprodução e hipóteses ainda não comprovadas.
```

Se o assistente não descobrir as skills automaticamente, peça que leia
`.agents/skills/bodyworks-feature/SKILL.md` ou
`.agents/skills/bodyworks-bugs/SKILL.md`. Não exige plugin, assinatura ou agente
específico. Sem IA, siga as mesmas etapas diretamente no código e terminal.
Os exemplos ilustram o processo; não anunciam features nem defeitos existentes.
