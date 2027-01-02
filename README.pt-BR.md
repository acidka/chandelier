<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/brand/hero-dark.svg">
    <img alt="Chandelier — light up Illustrator for AI agents" src="docs/assets/brand/hero-light.svg" width="100%">
  </picture>
</h1>

<p align="center">
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-0F1B2D"></a>
  <a href="https://www.npmjs.com/package/chandelier-mcp"><img alt="npm" src="https://img.shields.io/npm/v/chandelier-mcp?color=0F1B2D"></a>
  <img alt="macOS and Windows" src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-0F1B2D">
  <img alt="Adobe Illustrator 2025+" src="https://img.shields.io/badge/Illustrator-2025%2B-0F1B2D">
  <img alt="MCP server" src="https://img.shields.io/badge/MCP-server-0F1B2D">
  <a href="https://glama.ai/mcp/servers/acidka/chandelier"><img alt="Chandelier MCP server on Glama" src="https://glama.ai/mcp/servers/acidka/chandelier/badges/score.svg"></a>
  <a href="https://mcpservers.org/servers/acidka/chandelier"><img alt="Listed on mcpservers.org" src="https://mcpservers.org/badge.svg"></a>
  <a href="https://ko-fi.com/acidka"><img alt="Support on Ko-fi" src="https://img.shields.io/badge/Ko--fi-support-FF5E5B?logo=kofi&logoColor=white"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.uk.md">Українська</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a> · <a href="README.es.md">Español</a> · <b>Português</b> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a>
</p>

<p align="center">
  <a href="#quick-start"><b>Início rápido</b></a> ·
  <a href="#features"><b>Recursos</b></a> ·
  <a href="#what-you-can-ask"><b>O que pedir</b></a> ·
  <a href="#chandelier-panel"><b>Painel do Chandelier</b></a> ·
  <a href="#how-it-works"><b>Como funciona</b></a> ·
  <a href="#status"><b>Status</b></a>
</p>

> Tradução do [README](README.md) em inglês; se algo divergir, vale a versão em inglês. A documentação do projeto
> está em inglês.

**Chandelier** é um servidor [MCP](https://modelcontextprotocol.io) que dá aos agentes de IA (Claude Code, Claude Desktop, Cursor, Codex…)
mãos e olhos no **Adobe Illustrator**. Eles criam documentos prontos para gráfica, editam, olham o resultado, corrigem e
exportam. Com uma conexão persistente, uma chamada custa **~5 ms em vez de ~330 ms**, e uma página inteira é **uma
chamada**.

<p align="center">
  <img alt="Demo: o Claude cria no Illustrator, via Chandelier, um calendário de parede 2027 de 12 páginas, confere, corrige a cor dos títulos e exporta um PDF/X-4" src="docs/assets/readme/demo-calendar.gif" width="100%">
</p>

> *Chandelier* é *люстра* (lustre) em ucraniano, e «люстра» é como os designers ucranianos chamam o Illustrator.

<a id="features"></a>
## Recursos

<table>
  <tr>
    <td width="50%"><b>⚡ Rápido</b><br>~5 ms por chamada, até 1 000 passos em um <code>batch</code></td>
    <td width="50%"><b>👀 Confere o próprio trabalho</b><br>Renderiza a página, compara com a sua referência e lista cada diferença</td>
  </tr>
  <tr>
    <td width="50%"><b>🖨️ Pronto para gráfica</b><br>CMYK, sangria real, cores especiais, trapping, PDF/X-4 e um <code>preflight</code> minucioso</td>
    <td width="50%"><b>📐 34 produtos gráficos</b><br>Cartões, livretos, dobras, banners, adesivos com corte especial: preparados em uma chamada</td>
  </tr>
  <tr>
    <td width="50%"><b>🌿 De imagem para vetor</b><br><code>scene</code> transforma uma imagem em formas limpas e editáveis com amostras globais</td>
    <td width="50%"><b>🏭 Produção em série</b><br>Um arquivo por linha do CSV, a mesma edição em uma pasta inteira, cores da marca</td>
  </tr>
  <tr>
    <td width="50%"><b>🧰 Scripts completos</b><br>ExtendScript com biblioteca de apoio e receitas prontas quando as ferramentas não bastam</td>
    <td width="50%"><b>🛟 Seguro por padrão</b><br>Não mexe em documentos que não pediram para alterar; limpa o que uma chamada com falha deixou</td>
  </tr>
</table>

**[Todos os recursos →](docs/i18n/pt-BR/features.md)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="docs/assets/readme/speed-light.svg" width="100%">
</picture>

<p align="center"><sub>Mesmas tarefas, agentes Claude novos, 2026-11-22. <a href="docs/i18n/pt-BR/features.md#why">Os números</a> · <a href="docs/research/benchmarks.md">todas as execuções e ressalvas</a></sub></p>

<a id="quick-start"></a>
## Início rápido

**Requisitos:** macOS ou Windows 11, Adobe Illustrator 2025 ou mais recente aberto; Node.js 22.15 ou mais recente para tudo, menos o Claude Desktop.

**Claude Code — plugin (recomendado):** o servidor MCP, uma skill de Illustrator e os comandos `/ai-preview` e
`/ai-preflight`.

```
/plugin install chandelier --marketplace acidka/chandelier
```

**Claude Desktop:** baixe `chandelier-<version>.mcpb` das [releases](https://github.com/acidka/chandelier/releases) e
abra o arquivo (ou **Settings → Extensions → Install extension**). Ele traz as próprias dependências e roda no Node
embutido do Claude Desktop.

**Cursor e VS Code — com um clique:** [![Install in Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=chandelier&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsImNoYW5kZWxpZXItbWNwIl19) [![Install in VS Code](https://img.shields.io/badge/Install%20in-VS%20Code-0098FF)](https://vscode.dev/redirect/mcp/install?name=chandelier&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22chandelier-mcp%22%5D%7D)

**Qualquer cliente MCP — só o servidor:**

```json
{ "mcpServers": { "chandelier": { "command": "npx", "args": ["-y", "chandelier-mcp"] } } }
```

No Windows use `"command": "cmd", "args": ["/c", "npx", "-y", "chandelier-mcp"]`: o Windows só tem `npx.cmd`. O plugin
e o pacote do Claude Desktop já cuidam disso.

**Confira se funciona** (com o Illustrator aberto): `npx -y chandelier-mcp try` cria em poucos segundos um pequeno
cartão de teste num documento novo e o deixa aberto (`--launch` abre o Illustrator antes).

**[Guia de instalação](docs/setup.md)** (em inglês): permissões, Windows, Codex e outros agentes, a skill do Illustrator, lista menor de ferramentas, logs, solução de problemas, build a partir do código.

<a id="what-you-can-ask"></a>
## O que pedir

> Recrie o pôster de `poster.png` como um documento CMYK A3 editável com 3 mm de sangria, usando amostras globais e
> estilos de parágrafo, e exporte um PDF/X-4.

> Faça um calendário de parede de 2027: 12 páginas A4 na horizontal, semana começando na segunda, números de semana
> ISO, fins de semana em vermelho.

> Faça o preflight do documento aberto, corrija todos os erros e me diga o que mudou.

> Faça um certificado para cada linha de `attendees.csv` e exporte um PDF por pessoa, com o nome dela.

<a id="chandelier-panel"></a>
## Painel do Chandelier

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/panel-dark.png">
  <img alt="O painel do Chandelier no Illustrator, três abas: o chat com o agente, as conversas anteriores e o status da conexão" src="docs/assets/readme/panel-light.png" width="100%">
</picture>

Converse com o agente sem sair do Illustrator. Selecione algo, escreva «deixe isto vermelho» e ele muda exatamente isso. Anexe capturas de tela, mantenha uma conversa por documento e trabalhe com Claude Code, Codex ou seu próprio agente, em nove idiomas. macOS, e Windows com Illustrator x64.

**[Como instalar e o que ele faz →](docs/i18n/pt-BR/panel.md)**

<a id="tools"></a>
## Ferramentas

**36 ferramentas** (37 com o painel), de `create_text` a `preflight`; toda ferramenta que altera um documento também pode ser um passo de `batch`.

[A lista por grupo](docs/i18n/pt-BR/features.md#tools) · [API reference com exemplos](docs/api/README.md) · [Agent guide](docs/agent-guide.md)

<a id="how-it-works"></a>
## Como funciona

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/how-it-works-dark.svg">
  <img alt="How a call travels: AI agent ⇄ MCP ⇄ Chandelier server (Node.js) ⇄ bridge (macOS JXA, Windows COM or the panel's socket) ⇄ Adobe Illustrator with the AIA runtime; previews, differences and preflight results go back to the agent" src="docs/assets/readme/how-it-works-light.svg" width="100%">
</picture>

Cada chamada vira um Apple event (macOS) ou uma chamada COM (Windows) que executa um comando do runtime; o runtime se
recarrega sozinho quando o Illustrator reinicia. No modo painel os mesmos comandos passam pelo painel (~1,6 ms por
chamada), e o painel envia ao servidor o que você seleciona e escreve. Arquitetura e decisões: [plan](docs/plan.md).

<a id="status"></a>
## Status

**0.13.0** (2027-01-01) para macOS e Windows: npm, MCP Registry, plugins do Claude Code e do Cursor, pacote do Claude Desktop.

[Novidades](CHANGELOG.md) · [Roteiro](docs/roadmap.md) · [Toda a documentação](docs/README.md) · [Como contribuir](CONTRIBUTING.md) (em inglês)

<a id="support"></a>
## Apoio

O Chandelier é gratuito e de código aberto, feito no tempo livre. Se ele economiza seu tempo no Illustrator, você pode
me pagar um café no Ko-fi:

<a href="https://ko-fi.com/acidka"><img alt="Support me on Ko-fi" src="https://storage.ko-fi.com/cdn/kofi3.png?v=6" height="40"></a>

Obrigado a [ChiayenGu](https://github.com/ChiayenGu) pelo novo visual do painel, conversas, imagens anexadas e a ponte para o Codex ([#1](https://github.com/acidka/chandelier/pull/1), [#4](https://github.com/acidka/chandelier/pull/4)), e a [cbnwtzvgf4-oss](https://github.com/cbnwtzvgf4-oss) pelos relatos de um pipeline de produção ([#2](https://github.com/acidka/chandelier/issues/2), [#3](https://github.com/acidka/chandelier/issues/3), [#5](https://github.com/acidka/chandelier/issues/5)).

<a id="licence"></a>
## Licença

Código: [MIT](LICENSE). O logotipo e as imagens de capa não são cobertos pela licença MIT: veja
[brand](docs/brand.md#licence). Adobe e Illustrator são marcas da Adobe Inc.; este projeto não é afiliado nem endossado
pela Adobe.
