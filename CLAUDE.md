# Caetech Bodyworks

Laboratório desktop local de modelagem automotiva paramétrica. Fonte de produto cumulativa:
`Caetech_Bodyworks_v0.16.pdf` (referência externa não incluída; não bloqueia o setup).
As páginas 194–213 consolidam a engenharia
vigente; os requisitos funcionais aprovados nas revisões anteriores continuam válidos.

- Seguir as fases e gates de `ROADMAP.md`; registrar estado real em `PROGRESS.md` e decisões em `docs/decisoes.md`.
- Avançar em etapas pequenas, verificáveis. Não afirmar compatibilidade com Automation sem evidência no SDK e no jogo.
- Não promover convenções propostas pela V0.16 a contratos estáveis sem provas no Geometry Lab e no SDK. Mudanças de arquitetura exigem decisão registrada.
- `src/core/`: dados, geometria e histórico puros; sem React, Three.js, Electron ou acesso ao sistema.
- `src/ui/`: workspace React e viewport Three.js; malha é derivada do projeto.
- `electron/`: arquivos e diálogos por IPC restrito; renderer sem Node, com isolamento e sandbox.
- Protótipo atual: autoria em milímetros; X longitudinal, Y para cima, Z lateral; origem no centro da carroceria. Esta convenção diverge da proposta V0.16 (X para frente, Y para esquerda, Z para cima; origem no centro do eixo dianteiro) e permanece experimental até decisão baseada em evidência.
- Interface, documentação e commits em pt-BR. Use tokens e componentes do Mothership DS; não altere o DS para este protótipo.
- Verificações e critérios de entrega: `TESTING.md`. Alterações de código exigem a base de checks e suítes pertinentes; mudanças só documentais têm verificação documental. Testes automatizados não substituem validação visual pelo Valnez.
- Progresso em `PROGRESS.md`; roteiro em `ROADMAP.md`; decisões em `docs/decisoes.md`; termos em `docs/glossario.md`.


## Prévia para validação

Ao abrir para o Valnez, usar `npm run preview`: começa com modelo básico em sessão
temporária, sem restaurar a recuperação do uso normal. Não abrir janela sem pedido.
`npm start` continua sendo o uso normal com recuperação. Não apagar projetos para resetar.
SDK/Automation ficam para depois por decisão do Valnez; priorizar o builder independente.

## Organização 0.8

Macro: Volumes, Seções, Silhueta/cabine. Meso: Linhas de design/Character Lines,
Transições, Perfis de superfície, Arcos de roda. Micro: Refino do perfil e Tratamento
de linhas. Ferramentas fora do escopo imediato devem ser preservadas e reposicionadas
no inventário de ROADMAP.md; não remover suas capacidades ou parâmetros silenciosamente.
Hatchback abre o projeto de validação; Novo e preview iniciam a carroceria guiada pronta para edição. O básico por seções fica em Edição avançada.

## Fontes por assunto

Seguir o índice e a leitura por tarefa de AGENTS.md. Arquitetura/contratos em
ARCHITECTURE.md; regras de UI/DS em UI_GUIDELINES.md; aceitação em TESTING.md.
As três camadas acima descrevem a interface existente. O fluxo Rascunho → Modelagem
→ Finalização é direção futura; a prioridade vigente está no ROADMAP.


## Prioridade de produto · 08/12/2026

O Valnez autorizou descartar propostas que prejudicam usabilidade e concluir o fluxo
principal sem aprovações intermediárias. Modelagem por regiões do carro é o padrão;
montagem por bordas fica como laboratório anterior. Não voltar a exigir escolha de
borda para posicionar cabine ou para-lamas. Preservar arquivos e o editor por seções.
Não declarar superfície de produção ou suporte SDK apenas por passar testes locais.
