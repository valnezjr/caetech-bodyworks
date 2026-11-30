# Caetech Bodyworks

Laboratório desktop local de modelagem automotiva paramétrica. Fonte de produto:
`~/Downloads/Caetech_Bodyworks_v0.8.pdf`. Revisões posteriores prevalecem sobre o histórico.

- Avançar em etapas pequenas, verificáveis. Não afirmar compatibilidade com Automation sem teste no SDK e no jogo.
- `src/core/`: dados, geometria e histórico puros; sem React, Three.js, Electron ou acesso ao sistema.
- `src/ui/`: workspace React e viewport Three.js; malha é derivada do projeto.
- `electron/`: arquivos e diálogos por IPC restrito; renderer sem Node, com isolamento e sandbox.
- Medidas de autoria em milímetros. Render/export GLB em metros, Y para cima, X longitudinal, Z lateral. Contrato do SDK ainda pendente.
- Interface, documentação e commits em pt-BR. Use tokens e componentes do Mothership DS; não altere o DS para este protótipo.
- Antes de entregar: `npm run check`, `npm test`, `npm run build`, `npm run test:ui`. Testes automatizados não substituem validação visual pelo Valnez.
- Decisões em `docs/decisoes.md`; termos em `docs/glossario.md`.

