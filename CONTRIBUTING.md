# Contribuir

Comece por [README.md](README.md) e [docs/CONTINUIDADE.md](docs/CONTINUIDADE.md).
Leia AGENTS.md e a documentação da área antes de editar. Não é necessário usar IA;
as skills locais são guias opcionais para assistentes e colaboradores.

Processos explicados, com exemplos para IA e uso manual:
[implementar features e investigar bugs](docs/DESENVOLVIMENTO.md).

1. Instale e execute pelo README. Registre ambiente e resultado inicial dos testes.
2. Escolha um problema pequeno, com exemplo reproduzível e resultado esperado.
3. Preserve os três modos de autoria e a leitura dos arquivos existentes. Mudanças
   de contrato exigem decisão em docs/decisoes.md e teste de migração pertinente.
4. Rode os checks de TESTING.md adequados à mudança. Separe falha anterior,
   regressão, dependência ausente e comportamento ainda não validado visualmente.
5. Entregue a alteração com motivo, comportamento resultante, evidências e limites.

Código de domínio fica em src/core; integração/visualização em src/ui; disco e
processos externos em electron. Não habilite Node no renderer para contornar IPC.
Interface, documentação e commits seguem pt-BR. Preserve alterações de outros autores.
Não remova ferramentas antigas ou converta projetos silenciosamente.

Atualize apenas as fontes afetadas: arquitetura para contratos, roadmap para planos,
progress para evidências e changelogs para entregas. Não anuncie como novo algo já
publicado; se não houver base publicada identificada, diga isso explicitamente.
Não crie versão semântica ou declaração de compatibilidade sem evidência.

Código e documentação próprios seguem a [licença MIT](LICENSE). Preserve os avisos
de copyright e licença ao redistribuir cópias ou partes substanciais. Credite
Valnez Júnior — Mothership Studios e mantenha as licenças das dependências.
