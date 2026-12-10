# Interface e acessibilidade

Regras para manter o Bodyworks. Estado e dívidas registrados em 2026-12-05.

## Base visual

Mothership DS 2.0.0 vem do snapshot versionado em vendor/. src/main.tsx importa
styles.css antes de src/style.css. App usa ThemeProvider com flat/dark e persist=false.
Esse é o par atual do produto; não declarar suporte a todos os temas por usar o DS.

Usar componentes e tokens disponíveis antes de criar variações locais. A API e os
tokens do snapshot podem ser consultados em `node_modules/mothership-ds/` após npm ci.
Os guias completos do repositório irmão Mothership DS são referências opcionais,
não incluídas nesta entrega; estas regras locais bastam para iniciar a manutenção.
Prefixo ms- pertence ao DS; controles específicos ficam no aplicativo, sem alterar
vendor para acomodar o protótipo. Não copiar obrigações de biblioteca (exports/stories)
para ferramentas internas do editor.

Dívida atual: src/style.css contém paleta --bw-* literal e ajustes locais de componentes.
Mapear cores/medidas aos tokens adequados e justificar exceções em decisão futura;
não afirmar conformidade visual integral. Medidas físicas da carroceria não são tokens CSS.

## Organização e interação

O fluxo principal usa partes do carro, com destino geométrico definido e controles
contextuais; começa numa carroceria pronta para editar. No editor avançado por seções,
Macro define volumes/proporções; Meso, superfícies e linhas; Micro, detalhes e acabamento.
Editor de pontos/Bézier é interação compartilhada, não uma camada de domínio.
Rascunho → Modelagem → Finalização é o fluxo futuro aprovado em docs/decisoes.md;
seus canvases guiados ainda não estão implementados.

Cada ação precisa de nome, estado atual e consequência clara. Campo deve indicar
unidade; erro explica impedimento e como corrigir. Processamentos longos mostram
andamento e não aplicam resultados a um estudo diferente. Gestos de autoria participam
do histórico; câmera e visualização não devem alterar silenciosamente a carroceria.
Ajuda contextual explica conceitos com frases curtas; instruções essenciais não ficam
acessíveis apenas por hover. Não usar tooltip como substituto de rótulo.

## Critérios para alterações de UI

- Controles operáveis por teclado, nome acessível e foco visível. Estados usam
  semântica HTML/ARIA apropriada e indicação além de cor.
- Diálogos gerenciam entrada, retenção e retorno de foco; painéis fechados saem do Tab.
  Overlays fixos usam portal quando ancestrais alterarem o posicionamento.
- Respeitar prefers-reduced-motion. Alterações de animação não podem impedir autoria.
- Conferir viewport, canvas e inspetores nas dimensões desktop usadas e em largura
  reduzida; registrar mínimo utilizável medido antes de prometer suporte mobile.
- Mudanças em tema devem ser verificadas nos pares declarados como suportados;
  expandir suporte exige testar os novos pares, sem pressupor herança automática.
- Documentar alternativa de edição por campos/teclado onde aplicável aos gestos de
  canvas. Acesso integral ao editor ainda exige auditoria, não está certificado.

Evidência visual e aceitação pelo Valnez seguem TESTING.md. Esta política é critério
para evolução; não é declaração de que toda a interface atual já a cumpre.
