# Caetech Bodyworks · instruções para agentes

Leia [CLAUDE.md](CLAUDE.md) antes de editar. As regras necessárias estão neste
repositório; não exigir dotfiles, vault ou Downloads do autor.
Para a passagem a colaboradores, comece por [docs/CONTINUIDADE.md](docs/CONTINUIDADE.md).
Não crie esforços em `.scratch/` sem pedido do Valnez.

## Leitura por tarefa

| Tarefa | Consultar |
| --- | --- |
| Retomar trabalho | PROGRESS.md (estado vigente no início) e prioridade vigente no ROADMAP.md. |
| Geometria, arquivos ou integração | ARCHITECTURE.md, módulo afetado e decisões pertinentes. |
| Interface ou CSS | UI_GUIDELINES.md e guias do DS indicados ali. |
| Verificar/entregar | TESTING.md; registrar apenas evidências realmente obtidas. |
| Produto e mudança de escopo | ROADMAP.md e docs/decisoes.md; glossário quando necessário. |

Preservar mudanças locais. Uma fonte por assunto; não copiar contratos para vários
arquivos. Regras aplicam-se ao trabalho novo; dívidas conhecidas não são certificação
nem autorização para refatorar fora do pedido.

## Skills incluídas

Disponíveis em `.agents/skills/`, sem instalação global. Em outros assistentes,
leia manualmente o SKILL.md pertinente; não dependem de ferramentas proprietárias.

- `bodyworks-feature`: implementar funcionalidades com critérios de aceitação.
- `bodyworks-bugs`: procurar/investigar bugs e corrigir quando solicitado.
- `bodyworks-geometria`: malhas, autoria, persistência e regressões geométricas.
- `bodyworks-interface`: gestos, worker, viewport e controles do editor.
- `bodyworks-validacao`: seleção de testes, evidências e entrega.

As cinco seguem o molde de papéis especializados do DS, com stack real, limites,
fluxo, critérios de qualidade e formato da entrega; adaptadas ao aplicativo.
Não carregar todas por rotina. Documentação em Markdown faz parte do repositório;
não exige serviços externos. Publicação, push e escolha de licença dependem do autor.

Processos, critérios de conclusão e exemplos de uso: [docs/DESENVOLVIMENTO.md](docs/DESENVOLVIMENTO.md).
