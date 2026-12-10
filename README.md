<div align="center">

# CAETECH / BODYWORKS

**Um laboratório aberto de carrocerias paramétricas.**

Modele proporções, explore silhuetas e continue a construção do editor.

![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-83d5ff)
![Estado experimental](https://img.shields.io/badge/estado-experimental-e7b86d)
![Electron e React](https://img.shields.io/badge/desktop-Electron%20%2B%20React-9aa9b7)

[Começar](#executar) · [Contribuir](CONTRIBUTING.md) · [Processos e skills](docs/DESENVOLVIMENTO.md) · [Roadmap](ROADMAP.md)

</div>

![Editor de carrocerias por regiões, com viewport 3D e controles de proporção](docs/images/editor.png)

*Captura do protótipo durante os testes do fluxo guiado; não representa qualidade de superfície certificada.*

Protótipo desktop local para criar carrocerias paramétricas, feito com React,
TypeScript, Three.js e Electron. Sem conta ou serviços remotos em execução.
O número 0.8.0 em package.json identifica o protótipo; não é uma versão publicada.

## Estado da entrega

Preparado para continuidade por outros colaboradores em 10/12/2026.
O desenvolvimento foi interrompido pelo autor por custo e resultado insuficiente
para seu objetivo. Há experimentos aproveitáveis, mas a usabilidade e a qualidade
geométrica ainda precisam de avaliação. Consulte [a passagem do projeto](docs/CONTINUIDADE.md)
antes de escolher o próximo trabalho.

O fluxo principal abre uma carroceria editável por regiões, com quatro silhuetas,
controles de proporção, seleção de partes, histórico, arquivos e GLB.
O editor por seções e a montagem modular anterior continuam como laboratórios.
Vidros do fluxo principal são regiões visuais; rodas são referências e não entram
no GLB. Não há compatibilidade comprovada com Automation/SDK, superfícies de produção,
certificação G2 ou detecção geral de auto-interseções. Não existe instalador pronto.

## Executar

```bash
git clone https://github.com/valnezjr/caetech-bodyworks.git
cd caetech-bodyworks
```

Na raiz do repositório:

```bash
npm ci
npx install-electron --no
npm run build
npm start
```

Ambiente registrado no desenvolvimento: CachyOS, Node 26.13.1, npm 12.2.2 e
Electron 45.5.0. Use esse conjunto como referência inicial; Windows, macOS e outras
distribuições ainda precisam de validação. Não há matriz de suporte certificada.
A instalação exige internet para dependências e runtime; depois o app funciona offline.
O snapshot do Mothership DS já está em `vendor/`; não exige clonar outro projeto.

- `npm run dev`: Electron com recarga da interface.
- `npm run dev:web`: prévia no navegador, no endereço mostrado pelo Vite.
- `npm run preview`: depois do build, sessão desktop temporária sem restaurar a recuperação normal.
- `npm start`: uso normal, com recuperação local. Recuperação não substitui salvar.

## Primeiro uso

1. Use **Novo**, selecione uma região na malha ou na lista e ajuste seus campos.
2. Troque a silhueta, experimente proporções e use desfazer/refazer.
3. Salve um `.caebody` e reabra para conferir a autoria. GLB é saída geométrica,
   não substitui o projeto editável.
4. Acesse **Edição avançada → Abrir editor por seções** para os laboratórios antigos.
   O exemplo `examples/hatchback-moderno.caebody` pertence a esse editor.

Arraste para orbitar, botão direito para mover, rolagem para zoom. Nas vistas
ortográficas, arrastar move a câmera. Ctrl+S salva, Ctrl+O abre, Ctrl+Z desfaz,
Ctrl+Shift+Z ou Ctrl+Y refazem. Gestos de edição podem ser cancelados com Esc.
No navegador, salvar faz download; diálogos nativos e pacote Blender exigem desktop.

**Pacote 3D** detecta Blender no PATH ou permite escolher o executável. Blender é
opcional para edição/GLB e necessário para FBX. A ponte foi exercitada localmente
com Blender 4.5.17 LTS, sem comprovar suporte geral a outras versões.
O pacote contém Body.glb, Body.fbx, project.caebody, manifest.json, report.json e
conversion.log. Não é um mod pronto para o Automation.

## Verificar

```bash
npm run check
npm test
npm run build
npx playwright install chromium
npm run test:ui
```

A suíte geral tinha falhas conhecidas no laboratório avançado na última rodada
registrada; veja [TESTING.md](TESTING.md) e [PROGRESS.md](PROGRESS.md).
Testes de UI usam o build e portas locais; execute-os em sequência.

## Documentação e colaboração

| Assunto | Fonte |
| --- | --- |
| Retomada, pendências e preparação para GitHub | [Passagem](docs/CONTINUIDADE.md) |
| Como contribuir | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Implementar features e investigar bugs | [Processos e exemplos](docs/DESENVOLVIMENTO.md) |
| Agentes e skills locais | [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md), [.agents/skills](.agents/skills) |
| Módulos, persistência e exportação | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Interface e acessibilidade | [UI_GUIDELINES.md](UI_GUIDELINES.md) |
| Testes e critérios de aceitação | [TESTING.md](TESTING.md) |
| Prioridades e histórico de evidências | [ROADMAP.md](ROADMAP.md), [PROGRESS.md](PROGRESS.md) |
| Decisões e termos | [Decisões](docs/decisoes.md), [glossário](docs/glossario.md) |
| Histórico e texto para divulgação | [CHANGELOG.md](CHANGELOG.md), [CHANGELOG-DISCORD.md](CHANGELOG-DISCORD.md) |

Segue o padrão mínimo Mothership: uma fonte por assunto, estado real separado de
planos, evidências de teste separadas de aprovação humana e manutenção proporcional.
As regras necessárias para continuar estão neste repositório; arquivos pessoais e
repositórios irmãos citados no histórico são referências opcionais indisponíveis no clone.

## Licença e créditos

Criado por **[Valnez Júnior](https://github.com/valnezjr) — Mothership Studios**.
Disponível sob a [licença MIT](LICENSE): você pode usar, modificar e redistribuir,
inclusive comercialmente, preservando o aviso de copyright e o texto da licença
nas cópias ou partes substanciais do software.

Ao compartilhar o projeto ou um derivado, dê crédito à origem. As obrigações de
licenciamento são as do arquivo LICENSE, sem cláusulas adicionais à MIT.
Mothership DS, React, Three.js, Electron e demais dependências conservam suas
próprias licenças; o snapshot do DS inclui seu LICENSE dentro do tgz.
