# Verificação e aceitação

## Ambiente e comandos

Scripts vigentes em package.json são a fonte executável. Instalação e ambiente:
[README](README.md#executar). Base para alterações de código:

```bash
npm run check
npm test
npm run build
npm run test:ui
```

Dependências de ambiente: Node/npm compatíveis com o projeto, Chromium do Playwright
para UI, Electron para testes nativos e Blender para conversão real. Falta de dependência
é bloqueio registrado, nunca teste aprovado. Usar perfis/destinos temporários nos testes;
não mexer no projeto aberto do usuário. Não abrir janela sem pedido.

## Cobertura por alteração

| Área | Verificação pertinente | Critério de aceitação |
| --- | --- | --- |
| Curvas, forma e rodas | npm test; test:curves, test:planes, test:wheels, test:wheel-integration ou test:wheel-canvas conforme mudança | Forma coerente com controles; simetria, malha e autoria preservadas nos casos exercitados. Integração compara reflexos com posições idênticas, ajuste à chapa e normais no GLB. |
| Janelas e refino | npm test; test:windows, test:auto-windows, test:window-seal, test:refine-body conforme mudança | Recorte/acabamento sem degeneração nos casos; histórico e arquivo preservam o resultado. |
| Fluxo do editor | test:ui, test:layers | Selecionar, editar, desfazer/refazer e alternar camadas sem perder autoria. |
| Base LMH e vidros curvos | npm test; test:lmh-windows | Nariz e cauda distintos; contorno físico, vedação, normais e GLB conferidos em close. |
| Ombro e capô baixo | npm test; test:wheel-shoulder | Abertura acima do capô encontra a face externa; peça separada acompanha o ombro autoral, preserva parâmetros, fechamento, GLB e recuperação. |
| Resposta das caixas | test:wheel-performance, test:wheel-canvas, test:wheel-sliders | Última edição prevalece sobre jobs antigos; retorno do worker não reconstrói a abertura; prévia termina em qualidade completa. Latências medidas em test-results/wheel-performance.json são evidência local, não garantia de FPS no desktop. |
| Falhas de processamento | test:loading | Timeout e erro de comunicação liberam comandos de refino/exportação, encerram o worker e preservam o estudo. |
| Persistência/IPC | npm test; test:native-modeling; test:desktop quando pertinente | Salvar/reabrir conserva o estudo; arquivo antigo migra; erros não corrompem o original. |
| FBX/ponte | Testes de bridge em npm test e integração desktop com Blender disponível | Conversão e reimportação reais, relatório sem divergências fora da tolerância do teste. Não equivale a mod válido. |
| Interface/estilo | Fluxo afetado e inspeção visual segundo UI_GUIDELINES.md | Controles legíveis, foco/teclado e layout utilizáveis no par flat/dark; validação humana registrada separadamente. |
| Documentação | Links locais, comandos existentes, coerência de versões/prioridades | Nenhuma afirmação de implementação ou teste sem evidência. Não executar suite de código por mudança só textual. |

Os nomes na tabela após o primeiro comando abreviam `npm run <nome>`. Rodar a base e
as suítes afetadas para código, sem repetir testes já aprovados sem motivo novo.
Registros históricos de resultados em PROGRESS.md não comprovam o checkout atual.

## Aceitação humana e externa

Validação automatizada não substitui inspeção pelo Valnez. Ao abrir prévia a pedido,
usar `npm run preview`: sessão temporária básica; Hatchback é o estudo de validação.
Conferir forma em vistas ortográficas/3D e reflexos, editar, salvar/reabrir e comparar
exportação. Não fechar, resetar ou recarregar a janela de trabalho sem autorização.

Automation: registrar versões do jogo/importador, arquivo de entrada, procedimento,
resultado e evidência. Aceitação futura inclui body selecionável, materiais/slots
editáveis, fixtures e deformação quando exigidas, além de salvar o veículo no jogo.
Fixtures/rodas aceitas por outra ferramenta não aprovam o body do Bodyworks.

## Lacunas conhecidas

F1/F2/F4/F5/F6 não aprovados integralmente. Não há prova geral de G2, ausência de
auto-interseção, compatibilidade com Automation, acessibilidade completa ou fluidez
na GPU do Valnez. Para-brisas, portas/painéis e caixas de roda exigem o trabalho e a
conferência previstos no ROADMAP. Registrar comando, resultado, limitações e validação
humana pendente em PROGRESS ao entregar alterações significativas.

## Desenho por pontos

`node --test --test-isolation=none tests/surface-loops.test.ts`: persistência,
histórico, rejeições, vidro/vedação, costura central, painéis com vidro, capô/porta-malas,
caixas de roda e LMH. `npm run test:surface-cuts`: cliques e arraste reais,
cancelamento, desfazer/refazer, ocultar/restaurar, GLB, arquivo e recuperação.
A malha fechada validada não comprova ausência geral de auto-interseções nem
aprovação visual do usuário.

Arredondamento: a suíte surface-loops também verifica tangência e raio numa
superfície plana em mm, raios distintos, limitação local, persistência e edição
de pontos. O teste surface-cuts exerce aplicação conjunta/individual, histórico,
inserção/remoção e conversão das janelas anteriores.

`npm run test:surface-rounding` confere o caso denso em close e exporta vidro e
painéis. A espera de download inclui o cálculo assíncrono de exportação (até 90 s
no teste); o job de cálculo do produto mantém seu limite de 60 s. Evitar executar
QA visual pesada junto da suíte completa para não distorcer os tempos locais.

Para conferir só o fluxo de edição sobre uma carroceria já refinada:
`node tests/surface-cuts-ui.mjs --basic --refined`. O fluxo completo sem flags
também inclui a conversão do caso antigo; `test:surface-rounding` cobre o caso
denso arredondado e o GLB em close.

`npm run test:surface-orbit` verifica órbita e resize sem reconstrução das amostras
3D, sem jobs geométricos e sem alterar autoria. Uma edição invalida o cache e a
órbita seguinte volta a reutilizá-lo. A projeção deve mudar com a câmera.
`test:wheel-performance` também verifica reutilização no editor de curvas. Tempos
headless são diagnóstico local; não demonstram FPS no desktop.


`npm run test:visual-language` cobre preset global, alterações parciais por região,
seleção de linhas em grupo, retorno à herança, refino individual com ponto protegido,
histórico, arquivo, recuperação e GLB. `tests/visual-language.test.ts` cobre parser,
herança, cinco presets nas bases básico/hatchback/LMH, raios e refino com limites.
A configuração de continuidade não certifica a carroceria inteira como G2/Class A.


`npm run test:rear-windshield` usa a cópia sanitizada do estudo com portas e dois
para-brisas densos, valida a malha completa e captura o vidro traseiro no renderer
real. A suíte surface-loops conserva o mesmo caso como regressão geométrica e
confere capô/porta-malas simétricos com uma peça central fechada.


`npm run test:greenhouse-junction` arrasta a junção do estudo recuperado na vista
frontal, verifica descida de 53 mm com centro fixo e confere desfazer/refazer.
`tests/canvas.test.ts` também verifica a seleção conjunta, ausência de overshoot e
os planos compartilhados da junção. `data-mesh-current` distingue o par projeto/malha
atual nos testes de interface, evitando capturar uma prévia antiga como resultado.


`tests/overlay-contract.test.cjs` analisa os dois overlays com o parser da toolchain
Vite e rejeita avaliações de superfície no render ou listener de câmera duplicado.
Complementa a regressão real de órbita; projeção continua livre para acompanhar a câmera.


`tests/supercar.test.ts` cobre proporções, motor central, diferença das extremidades,
persistência, vidros e fechamento com caixas de roda. `npm run test:supercar` cria a
base pelo catálogo, confere as três vistas, salva o projeto e exporta GLB com vidros.


Revisão das bases de 06/12/2026: LMH usa surfaceLoops para o para-brisa e ajuste automático nas laterais.
`tests/lmh-body.test.ts` verifica também largura física das cristas, canopy e
pontões, persistência dos contornos e fechamento. O teste de close continua
verificando normais e exportação GLB. Dimensões autorais não comprovam réplica.


`npm run test:lmh-cockpit` compara a base anterior, raios dos recortes, linguagem
orgânica na cabine, refino automático e base atual, com câmera fixa. Registra
máximo deslocamento amostrado da chapa e capturas em test-results/lmh-cockpit-*.
`node tests/lmh-cockpit-ui.mjs after` verifica somente a versão atual e suas vistas.
O fixture guarda a forma anterior para evitar comparar duas cópias do preset atual.
A regressão em lmh-body testa tangente horizontal central, alinhamento teto/lateral,
edição dos perfis e persistência. Isso não certifica continuidade geral G2.


## Composição modular experimental

`npm run test:modules` combina núcleo e UI com perfil de navegador temporário.
Cobre base neutra/exemplo, 13 formas, borda compartilhada/ocupada, simetria, casca,
persistência, histórico, cópia independente, remoção, seleção na malha,
arraste/teclado de dimensão, refino de ponto, recuperação e GLB. A prévia não
entra no projeto. Capturas em test-results/modular-body.png e modular-catalog.png.
Não comprova qualidade de junção, auto-interseções, interiores ou integração dos
recortes convencionais. Conferência humana continua separada.


## Fluxo principal por regiões · 08/12/2026

`npm run test:body` verifica o domínio guiado e seu fluxo real de navegador. A entrada
sem recuperação e Novo começam num carro. Suítes por seções usam explicitamente
`?editor=sections`, mantendo testes desse editor separados da nova inicialização.

Cobertura: quatro silhuetas, anatomia (cabine não prolonga o carro, para-lama só afeta
seu eixo), fechamento/simetria, extremos, offsets locais, arquivo/histórico, prévia,
adição/remoção, teclado/arraste/Escape, salvar/abrir/recuperar e GLB com materiais.
A UI verifica 1480×940 e 1024×768, sem rolagem horizontal. Capturas em test-results/
guided-body-start.png, guided-body-side.png e guided-body-compact.png.
GLB deve ter somente a carroceria, sem rodas de referência ou prévia.

Teste guiado aprovado não aprova os casos antigos de refino/window-loading, G2,
ausência geral de auto-interseção ou integração SDK. Não substituir validação humana
por afirmação de que o produto inteiro foi aprovado.
