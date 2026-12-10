# Changelog

## 2026-12-10 · snapshot público de continuidade

Publicado no GitHub: commit `1802c51`, branch main,
https://github.com/valnezjr/caetech-bodyworks . Primeira base pública identificada.
Inclui o trabalho local acumulado descrito abaixo; essas entradas permanecem como
histórico das etapas, não como novas releases separadas. Sem nova versão semântica.
Licença MIT com copyright de Valnez Júnior — Mothership Studios, README com captura,
cinco skills e processos de desenvolvimento. Check/build e verificação documental
locais passaram; suíte geral, UI e instalação em clone limpo não repetidas na entrega.
Sem instalador ou compatibilidade Automation certificada.

## 2026-12-10 · documentação de passagem — revisão local

Base publicada não identificada; HEAD local `720a8c6`, sem remoto configurado.
Esta etapa modifica documentação e inclui skills; não anuncia recursos novos do editor.

### Continuidade e colaboração
- Licença MIT escolhida pelo autor, com copyright e créditos preservados.
- README público com navegação, badges e captura real do editor.
- Cinco skills no molde de papéis do DS, com limites, stack real, fluxo, critérios
  e formato da entrega adaptados ao Bodyworks. Relações entre papéis documentadas.
- README com setup portátil, estado real, limites e índice de fontes.
- CONTRIBUTING e guia de passagem com módulos, pendências e preparação para GitHub.
- Skills locais de geometria, interface e validação, sem instalação global.
- Skills de implementação de features e investigação de bugs, com processos,
  critérios de conclusão e exemplos documentados para uso com ou sem IA.
- Instruções deixam de exigir dotfiles e checkout irmão do DS.

### Validação e limites
- Links locais, frontmatter, caminhos de entrada, diff --check, check e build passaram.
- Build com avisos de diretivas do DS e tamanho do bundle.
- Sem nova suíte geral/UI, clone limpo, teste em outra plataforma ou aprovação humana.
- Código próprio sob MIT; PDF externo não incluído.
- Sem commit ou publicação; recursos e falhas anteriores permanecem registrados abaixo.


## 2026-12-08 · editor de carrocerias por regiões — revisão local

Sem publicação ou nova versão semântica. Base publicada não identificada;
HEAD local continua `720a8c6`. Delta desta etapa sobre o trabalho local de 07/12:
substituição do fluxo principal por regiões anatômicas, preservando os laboratórios.

### Modelagem
- Novo abre uma carroceria pronta para editar, com quatro silhuetas e vidros visuais.
- Cabine sobre a base; frente/traseira nas extremidades; arcos/para-lamas nos eixos.
- Proporções, solo, distância entre eixos e diâmetro dos pneus com resposta geométrica.
- Detalhes têm destino definido e prévia; não exigem descobrir uma borda livre.
- Pele contínua, fechamentos e espessura; alterações preservam offsets locais.

### Interface e arquivos
- Lista de partes e controles contextuais; alças, teclado e enquadramento sincronizado.
- Cabeçalho compacto e nomes/rótulos legíveis em 1024×768.
- Histórico, arquivo, recuperação e GLB integrados ao novo caminho.
- Editor por seções e laboratório anterior continuam acessíveis. Sem migração automática.
- Rodas auxiliares, prévia e IDs de picking não entram no GLB.

### Validação e limites
- Check/build/diff --check; 12 testes específicos; UI guiada, UI geral e camadas passaram.
- Casos exercitados: quatro silhuetas, extremos, fechamento, autoria local, arraste,
  Escape, histórico, arquivo/recuperação e materiais no GLB. Capturas inspecionadas.
- Geral intermediária 18/22 arquivos. Montagem corrigida e repetida; bridge 4/4 fora
  do sandbox. Duas falhas antigas no laboratório avançado; sem nova rodada integral.
- Vidros visuais sem interior/vedação; sem portas articuladas, aerodinâmica calculada,
  certificação G2 ou compatibilidade Automation. Validação humana pendente.

## 2026-12-07 · composição modular — revisão local não publicada

Base de comparação: HEAD local `720a8c6`; nenhum commit publicado identificado.
O núcleo modular já estava sem commit antes desta tarefa; o delta desta etapa o
integra ao app e acrescenta catálogo, montagem e interação. Sem nova versão semântica.

### Montagem e autoria
- Base neutra e exemplo de frente; inventário de 13 formas iniciais no ROADMAP.
- Adicionar/conectar automaticamente à borda livre sugerida; prévia translúcida.
- Seleção na malha, contorno, dimensões por alças/campos/teclado e enquadramento.
- Nome, remoção, pontos/Bézier/tangentes em refino recolhido; cópia secundária.
- Histórico, cancelamento de arraste, arquivo/recuperação e exportação GLB.

### Compatibilidade e limites
- Autoria opcional modularBody existente preservada; sem converter estudos antigos.
- Recortes/rodas/vidros e tratamentos convencionais não integram a nova malha.
- Formas iniciais, sem interiores ou aerodinâmica calculada; borda comum não prova G2.
- Cabine é continuação do módulo; não insere um volume sobre uma chapa existente.
- Sem validação Automation/SDK, aprovação visual humana ou garantia de auto-interseção.

### Validação
- Check/build/diff --check, núcleo modular, UI modular e UI geral passaram.
- Todas as formas: fechamento básico, arquivo e autoria no exemplo/base neutra.
- Capturas inspecionadas; suíte geral intermediária 17/20 arquivos, três falhas.
  Bridge passou fora do sandbox (4/4); refine-body/wheel-performance permanecem.
- Ajustes finais cobertos por testes específicos; sem nova rodada integral.

## 2026-12-06 · cockpit LMH e alcance dos tratamentos — revisão local

Sem publicação; permanece o mesmo HEAD local registrado abaixo.
- Teto/cockpit remodelados por perfis Bézier editáveis; centro sem bico e junção
  teto/lateral com tangentes alinhadas. Transição localizada na cabine.
- Para-brisa mais longo e cantos arredondados a 70 mm.
- Teste comparativo distingue raios dos recortes, linguagem orgânica e refino.
  Medidas no cockpit anterior: 0 / 19,99 / 0,061 mm de deslocamento máximo da chapa.
- Formato V3 preservado; exemplo LMH atualizado e relido sem perda de autoria.
- Não adiciona fillet volumétrico automático nem comprova réplica ou Automation.
- Check/build, UI, seis testes LMH, core/base LMH e GLB passaram.
- Geral: 159/162 passaram na rodada intermediária. Serialização de -0 corrigida;
  persistência e auto-windows (2/2) passaram na repetição. Permanecem as duas falhas
  registradas de refine-body e wheel-performance; sem nova rodada integral.
- Comparação em close/frente/lateral/superior/3D inspecionada; validação humana pendente.

## 2026-12-06 · revisão local das bases LMH e Supercarro / hipercarro

Publicação: nenhuma identificada; repositório sem remoto. Commit publicado não
verificado. HEAD local: `720a8c6`; as bases e grande parte do builder já existiam
como trabalho local antes desta revisão. Este registro descreve apenas o delta
desta tarefa, sem anunciar o restante como novidade ou inventar versão.

### Geometria
- Estações e transições refeitas nas duas bases para alargar cristas/pontões,
  reduzir vales e melhorar a ligação entre canopy, ombros e cobertura do motor.
- LMH com interpolação longitudinal refinada e canopy mais alto/alongado.
- Fechamento frontal menos profundo e transições transversais mais largas.

### Vidros e correções
- LMH recebe para-brisa por pontos e janelas laterais adaptadas à nova cabine.
- Para-brisa do supercarro reposicionado para manter fechamento na nova superfície.

### Compatibilidade
- Sem mudança do formato V3; projetos anteriores preservam sua autoria.
- Novas formas disponíveis ao iniciar uma base. Não reescreve estudos existentes.
- Body genérico sem faróis, entradas, asas ou outras fixtures incorporadas.
- Compatibilidade com Automation/SDK e colocação de fixtures ainda não verificadas.

### Validação e limites
- Check, build, UI geral, UI supercarro, GLB e close LMH passaram.
- Sete testes específicos, core/base LMH e ajuste automático (2/2) passaram.
- Bridge passou fora do sandbox. Exemplos .caebody gravados e relidos em examples/.
- Vistas inspecionadas; validação visual do usuário pendente.
- Suíte geral intermediária: 15/20 arquivos passaram; auto-windows e core/base LMH
  passaram após correções; bridge passou fora do sandbox. Persistem falhas já
  registradas em refine-body e wheel-performance. Sem nova rodada integral.
- Coordenadas estimadas por referências reais, sem certificação de réplica/Class A.
