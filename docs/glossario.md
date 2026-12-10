# Glossário

- **Seção / loop transversal:** contorno transversal simétrico posicionado ao longo da carroceria.
- **Loft:** superfície derivada da interpolação entre seções correspondentes.
- **Projeto `.caebody`:** parâmetros editáveis, IDs e convenções de autoria.
- **GLB:** arquivo de geometria glTF binária; saída intermediária de inspeção nesta fase.
- **Geometry Lab:** laboratório inicial para validar geometria, persistência e integração.
- **Roda de referência:** guia visual de proporção e entre-eixos, sem simulação ou exportação.
- **Shoulder Line / linha de ombro:** curva que define o ombro e a musculatura externa da carroceria; pode elevar-se acima do capô central.
- **Beltline / linha de cintura:** borda inferior do greenhouse; é independente da linha de ombro.
- **Caixa de roda:** recorte lateral com retorno para dentro da carroceria, vinculado à posição do eixo.
- **Raio dos arcos:** ajuste circular compartilhado dos dois eixos; pernas verticais conectam o arco à base da carroceria. Cada eixo também pode ter largura, altura e posição próprias.
- **Profundidade da caixa:** distância transversal do retorno superior da abertura até sua parede interna.
- **Recorte da abertura:** contorno que delimita o espaço removido da lateral para a roda, vinculado ao eixo.
- **Fender / para-lama:** musculatura lateral em torno da abertura, com forma independente do recorte.
- **Crista do fender:** linha de maior projeção lateral do volume do para-lama.
- **Influência do fender:** extensão da transição entre a crista e a carroceria ao redor.
- **Seção do fender:** ajuste local de projeção e influência ao longo do arco.
- **Arch lip / borda da abertura:** acabamento junto ao recorte, independente da musculatura do para-lama.
- **Pacote 3D:** saída intermediária com GLB, FBX, projeto, manifesto, relatório e log.
- **Ponte Blender:** adaptador desktop que executa Blender em background e verifica o FBX por reimportação.
- **UV pelt:** disposição UV própria de carrocerias para orientar projeção e recortes de fixtures no Automation; ainda não implementada.

## Escalas de modelagem

**Macro:** Arquitetura e proporções gerais: volumes, segmentos, postura, silhueta, seções
transversais e greenhouse.

**Meso:** Linguagem das superfícies: musculatura, linhas de caráter, extremidades e fluxo.

**Micro:** Detalhamento e acabamento: vincos, raios, juntas, divisões, vidros, portas e recortes.

**Linha de design:** Curva semântica que estrutura a forma da carroceria.

**Loop de design:** Linha fechada que contorna a carroceria, ligando laterais e extremidades.
_Evitar_: Confundir com loop transversal.

**Tratamento da transição:** Caráter da união de superfícies junto a uma linha: marcada,
arredondada ou integrada.

**Marcada:** Transição com mudança de direção deliberada e aresta de caráter preservada.

**Arredondada:** Transição por uma região curva com raio e tangência definidos.

**Integrada:** Transição fluída na qual as superfícies se fundem sem uma quina perceptível.

**Continuidade G0:** Coincidência de posição na fronteira entre superfícies.

**Continuidade G1:** Compatibilidade de direções tangentes na fronteira.

**Continuidade G2:** Compatibilidade da curvatura na fronteira.


**Linguagem visual:** Padrão parametrizado de planicidade, volumes, tensão, vincos,
transições, continuidade desejada e raio padrão de novos recortes. Pode ser herdado
ou substituído por propriedade em regiões, linhas e junções.

**Refino com escopo:** Regularização das curvas existentes numa seleção, limitada
por intensidade, deslocamento avaliado e proteções de linhas/nós. Não escolhe a
linguagem visual nem substitui a autoria pela malha.
