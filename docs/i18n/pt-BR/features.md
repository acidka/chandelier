# Chandelier: Recursos

[← README](../../../README.pt-BR.md) · [Versão em inglês](../../features.md)

- **Rápido.** Um processo-ponte de longa duração e um runtime auxiliar carregado uma vez no Illustrator; cada chamada
  envia só um comando e seus argumentos. `batch` executa até 1 000 passos em uma ida e volta.
- **Ciclo curto.** Criar o documento, um lote de amostras e estilos, um de conteúdo, uma verificação
  (`preview {reference, preflight: true}`) e um fechamento (`documents save {export: [...]}`): cerca de oito chamadas
  ao Illustrator por página.
- **Poder total quando as ferramentas não bastam.** `run_script` roda ExtendScript com uma biblioteca de apoio
  (`AIA.text`, `AIA.swatch`, `AIA.at(artboard, …)` …), construtores `.jsx` reutilizáveis com argumentos e receitas
  prontas (mês de calendário, folha de etiquetas, cartão de visita, guia de estilo, amostras de cor, códigos EAN-13 / QR legíveis).
- **Confere o próprio trabalho.** `preview` devolve a imagem de uma prancheta, de objetos ou de uma área. Com uma imagem
  de referência, informa quanto o conteúdo foi deslocado ou escalado e lista cada diferença (movido e quanto, faltando,
  sobrando ou alterado) com os objetos. Também examina imagens e PDFs sozinho (tamanho, zoom com grade de coordenadas,
  amostras de cor), então os agentes não precisam instalar bibliotecas de imagem em Python. Nos clientes com MCP Apps, a
  prévia aparece também ao lado do chat, com botões de preflight e exportação.
- **De imagem para vetor.** `scene` lê uma imagem (ou parte dela), encontra tintas e regiões, ajusta cada borda
  compartilhada uma única vez e monta formas editáveis empilhadas com amostras globais em um só passo de desfazer;
  edições (mesclar, recolorir, remover, texto, degradês) e uma passada `refine` que compara o resultado com a imagem. No
  [benchmark público do PerfectVector](../../research/benchmarks.md#2k-scene-on-perfectvectors-tracer-benchmark--2026-11-28)
  (8 imagens, 2026-12-31): 7 399 âncoras e 99,17 % de correspondência na 0.12, contra 98,81 % na 0.8 e 19 118 e 96,82 % na 0.6
  (PerfectVector: 7 751, 99,13 %). Feito para ilustração orgânica; layouts e textos continuam sendo montados por medição.
- **Pronto para gráfica.** Documentos CMYK com sangria real, amostras globais de escala e cores especiais, estilos de
  parágrafo e caractere, exportação PDF/X-4 com caixas de corte e sangria exatas e output intents (FOGRA39, GRACoL…),
  trapping automático (Trap do Illustrator) e preto em sobreimpressão, conversão de cor. `preflight` verifica o que importa (RGB em CMYK, fontes faltando, texto estourado, linhas
  finíssimas, imagens em baixa resolução, branco em sobreimpressão, preto vazando a cor, bordas sem trapping, carga total de tinta, facas e chapas de acabamento, texto vazado pequeno, área segura e dobras, retículas que não imprimem…) e pode checar regras de marca.
- **Produtos gráficos preparados do jeito certo.** Requisitos de 34 produtos — cartões de visita, postais, flyers,
  papel timbrado, livretos, folders de três e duas dobras, pôsteres, banners roll-up, lonas, calendários, adesivos,
  cartelas de adesivos, etiquetas em rolo, tags de porta, displays de mesa, capas para lombada quadrada: formato, sangria, área de segurança, ppi, dobras, número de páginas — e uma
  chamada que prepara tudo: pranchetas nomeadas, guias que não imprimem (área de segurança, dobras, lombada, área do
  wire-o, ilhoses, base oculta) e uma linha de corte `CutContour`, também seguindo o contorno da arte.
- **Produção em série.** `data_merge` preenche um modelo a partir de CSV ou JSON (`{{name}}` em qualquer texto, fotos e
  cores trocadas, partes opcionais): uma prancheta por linha, folhas com várias cópias ou um PDF/PNG por linha.
  `batch {files}` aplica os mesmos passos a uma pasta. `swatches {recolor}` ajusta cada cor à paleta da marca, também a
  partir de uma biblioteca `.ase`. Sem agente: `npx chandelier-mcp run job.json` roda um trabalho salvo a partir
  de um script ou CI, com códigos de saída.
- **Efeitos e mais.** Efeitos vivos e editáveis (sombra, brilho, cantos arredondados, desfoque, deformação…),
  esmaecimento com máscara de opacidade, símbolos, traçado de imagem. Texto árabe, hebraico e índico sai correto sozinho.
- **Layout e entrega.** Tabulações com preenchimento, texto que continua em vários quadros, revincular imagens e
  `documents {action: "package"}`: uma pasta para a gráfica com o arquivo, seus vínculos e um relatório. Vários agentes
  podem trabalhar ao mesmo tempo, cada um no seu documento (`doc` em cada chamada).
- **Seguro por padrão.** Nunca abre o Illustrator sem ser pedido, nunca mexe em documentos que não criou ou que não pediram
  para alterar, remove o que uma chamada com falha criou, repete erros temporários do Illustrator e explica travamentos e
  tempos esgotados em palavras simples.
- **Ao seu lado** *(desde a 0.5; não mais experimental desde a 0.9)*. O [painel do Chandelier](panel.md) coloca um chat dentro
  do Illustrator: selecione algo, escreva «deixe isto vermelho» e o agente muda exatamente isso.
- **Feito para agentes.** Respostas compactas, convenções enviadas uma vez nas instruções do servidor, erros que dizem
  o que fazer em seguida e dez prompts prontos (comandos de barra nos clientes que os mostram): recriar um design, produtos
  gráficos, calendários, etiquetas, códigos de barras, mala direta, preflight, trapping, exportação. Os erros trazem um `code` estável, se algo chegou a rodar
  (se repetir é seguro) e a próxima chamada; as ferramentas só de leitura vêm marcadas para o cliente aprová-las sem
  perguntar. Para pipelines: um id em cada script e lote (`status {call}` após um timeout), `key` para rodar uma chamada
  uma única vez, `batch {expect_doc}` para conferir o documento antes.

<a id="what-you-can-ask"></a>
## O que pedir

> Recrie o pôster de `poster.png` como um documento CMYK A3 editável com 3 mm de sangria, usando amostras globais e
> estilos de parágrafo, e exporte um PDF/X-4.

> Prepare um livreto A5 de 16 páginas e um adesivo redondo com corte especial para o nosso logo, prontos para a gráfica.

> Faça um calendário de parede de 2027: 12 páginas A4 na horizontal, semana começando na segunda, números de semana
> ISO, fins de semana em vermelho.

> Faça o preflight do documento aberto, corrija todos os erros e me diga o que mudou.

> Troque a cor da marca em todo lugar para `cmyk(100, 60, 0, 10)` e exporte prévias PNG de cada prancheta.

> Faça um certificado para cada linha de `attendees.csv` e exporte um PDF por pessoa, com o nome dela.

> Abra cada `.ai` em `~/jobs/spring`, ajuste todas as cores às amostras de `brand.ase` e salve cópias em `~/jobs/out`.

<a id="tools"></a>
## Ferramentas

36 ferramentas (37 com o painel: `events`); toda ferramenta que altera um documento também pode ser um passo de `batch`.

| Grupo | Ferramentas |
|-------|-------|
| Sessão e documentos | `status` · `configure` · `documents` · `document_info` · `history` |
| Inspecionar | `find_items` · `get_items` · `get_tree` · `selection` · `fonts` |
| Criar | `create_text` · `create_shape` · `create_path` · `place` · `scene` (imagem → formas vetoriais) |
| Editar | `edit_text` · `modify_items` · `transform_items` · `duplicate_items` · `arrange_items` · `align_items` · `path_ops` · `delete_items` |
| Estrutura, cor e efeitos | `layers` · `artboards` · `swatches` · `styles` · `effects` |
| Montar | `batch` (também em muitos arquivos) · `run_script` · `data_merge` · `menu_command` · `symbols` |
| Ver, verificar, exportar | `preview` · `preflight` · `export` |
| Só no modo painel | `events` — o que você seleciona e escreve no [painel](panel.md); respostas no painel |

Coordenadas em todas as ferramentas: `[x, y, w, h]` a partir do canto superior esquerdo da prancheta, y para baixo, nas
unidades da sessão (pt, mm, in ou px). Catálogo completo: [plan § 6](../../plan.md#6-tool-catalogue); parâmetros, respostas e exemplos de requisição/resposta de cada ferramenta: [API reference](../../api/README.md); como os agentes
devem usá-las: [agent guide](../../agent-guide.md).

<a id="why"></a>
## Por quê

Controlar o Illustrator a partir de um agente exigia escolher: escrever arquivos ExtendScript (rápido, mas às cegas e
trabalhoso) ou chamar um servidor MCP ferramenta por ferramenta (prático, mas centenas de chamadas lentas). O
Chandelier é as duas coisas: ferramentas tipadas, lotes e scripts completos em uma conexão rápida, além dos recursos de
impressão que os trabalhos reais exigem.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="../../assets/readme/speed-light.svg" width="100%">
</picture>

Medido com agentes Claude novos nas mesmas tarefas (2026-11-22, Illustrator 29.1, Apple M1):

| Tarefa | Arquivos ExtendScript | [ie3 MCP](https://github.com/ie3jp/illustrator-mcp-server) | **Chandelier** |
|-----|-------------------:|-----------------------:|---------------:|
| **Recriar um design a partir de uma imagem** — tempo | 2,5 min | 5,0 min | **1,2 min** |
| chamadas · tokens de entrada | 16 · 0,81 M | 103 · 3,21 M | **11 · 0,42 M** |
| **Calendário de 12 páginas a partir de um print** — tempo | 2,7 min | 21,4 min | **2,0 min** |
| chamadas · tokens de entrada | 17 · 0,94 M | 365 · 13,3 M | **17 · 0,78 M** |
| **Custo por chamada** | ~150 ms | ~330 ms | **~5 ms** |

Todos os arquivos do Chandelier tiraram 9–10 de 10 nos checklists de qualidade, com amostras globais, estilos de
parágrafo e sangria de verdade. Métodos, todas as execuções e ressalvas: [benchmarks](../../research/benchmarks.md).
