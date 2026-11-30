# Decisões

## 2026-11-30 · Primeiro laboratório desktop

Fonte: autorização do Valnez para iniciar o desenvolvimento nesta conversa e PDF V0.8.

- Repositório próprio em `~/Projetos/caetech-bodyworks`; sem esforço em `.scratch/`.
- Electron, React, TypeScript, Vite e Three.js para a fase zero. A escolha será reavaliada após medições e testes de plataforma.
- Núcleo independente do renderer e do shell. Não introduzir Workers ou motores geométricos externos antes de demonstrar necessidade.
- `.caebody` é JSON versionado com unidades e eixos explícitos. Não salva uma malha como fonte de autoria.
- GLB é a primeira saída inspecionável. Não equivale ao contrato de importação do Automation.
- Histórico limitado a 80 operações; um arraste corresponde a uma operação. Recuperação local mantém uma cópia anterior válida.
- Reaproveitamento do CCC limitado aos padrões de UX. A inspeção inicial identificou o código em `ps-tech-toolkit/builder/`, organizado em scripts globais e interface React que adapta DOM e estado externos. Não há shared core extraído nesta entrega; não foi realizada auditoria completa do CCC.
- Componentes e tokens do Mothership DS 2.0.0 consumidos por snapshot local versionado. Sem alterar os outros repositórios.
- Contrato SDK, arcos, vidros, rigging, morphs, FBX e SSAP continuam pendentes. Não afirmar que o protótipo gera um body utilizável no jogo.

Validação realizada: tipos, build, geometria/serialização/histórico, escrita em arquivos com
acentos e espaços, fluxo de UI no Chromium e fluxo nativo no Electron. Capturas revistas
em 1480×940 e 1024×768 e na janela do Electron. Não houve validação no Automation ou Windows.
