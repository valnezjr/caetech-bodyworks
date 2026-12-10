# Definir consulta, reinício e persistência do Rascunho

Type: grilling
Status: open
Assignee: none
Blocked by: 05

## Question

Como implementar Rascunho apenas consultável após confirmar Modelagem, preservando estudo anterior ao recomeçar? Definir o estado anterior à confirmação, reinício/cópia e eventual desfazer da transição sem edições posteriores. Especificar representação persistida dos passos/curvas e geometria derivada, histórico, recuperação e abertura de arquivos antigos, sem fixar nova versão do formato antes de examinar a necessidade. Edição bidirecional após Modelagem está fora do escopo aprovado.

## Comments

### 2026-12-05 · Conversa de descoberta

Decisão de produto: após confirmar Modelagem, Rascunho apenas consultável; permitir recomeçar em nova tentativa preservando estudo anterior. Antes da confirmação, conferência permite corrigir curvas. Reorientar investigação para congelamento, reinício, persistência e histórico; edição bidirecional posterior saiu do escopo. Detalhes técnicos pendentes.

Fonte canônica: [experiência aprovada](../../../docs/decisoes.md#2026-12-05--experiência-aprovada-para-o-rascunho-guiado). Ticket permanece aberto: não confundir aprovação de comportamento com contrato técnico resolvido.
