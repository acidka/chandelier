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
  <a href="README.md">English</a> · <a href="README.uk.md">Українська</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a> · <b>Español</b> · <a href="README.pt-BR.md">Português</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a>
</p>

<p align="center">
  <a href="#quick-start"><b>Inicio rápido</b></a> ·
  <a href="#features"><b>Funciones</b></a> ·
  <a href="#what-you-can-ask"><b>Qué puedes pedir</b></a> ·
  <a href="#chandelier-panel"><b>Panel de Chandelier</b></a> ·
  <a href="#how-it-works"><b>Cómo funciona</b></a> ·
  <a href="#status"><b>Estado</b></a>
</p>

> Traducción del [README](README.md) en inglés; si algo no coincide, vale la versión inglesa. La documentación del
> proyecto está en inglés.

**Chandelier** es un servidor [MCP](https://modelcontextprotocol.io) que da a los agentes de IA (Claude Code, Claude Desktop, Cursor, Codex…)
manos y ojos en **Adobe Illustrator**. Crean documentos listos para imprenta, los editan, miran el resultado, lo
corrigen y lo exportan. Con una conexión persistente, una llamada cuesta **~5 ms en lugar de ~330 ms**, y una página
entera es **una sola llamada**.

<p align="center">
  <img alt="Demo: Claude crea en Illustrator con Chandelier un calendario de pared 2027 de 12 páginas, lo revisa, corrige el color de los títulos y exporta un PDF/X-4" src="docs/assets/readme/demo-calendar.gif" width="100%">
</p>

> *Chandelier* es *люстра* (lámpara de araña) en ucraniano, y «люстра» es como los diseñadores ucranianos llaman a Illustrator.

<a id="features"></a>
## Funciones

<table>
  <tr>
    <td width="50%"><b>⚡ Rápido</b><br>~5 ms por llamada, hasta 1 000 pasos en un <code>batch</code></td>
    <td width="50%"><b>👀 Revisa su propio trabajo</b><br>Renderiza la página, la compara con tu referencia y lista cada diferencia</td>
  </tr>
  <tr>
    <td width="50%"><b>🖨️ Listo para imprenta</b><br>CMYK, sangrado real, tintas planas, reventado, PDF/X-4 y un <code>preflight</code> minucioso</td>
    <td width="50%"><b>📐 34 productos de imprenta</b><br>Tarjetas, folletos, plegados, lonas, pegatinas troqueladas: bien preparados en una llamada</td>
  </tr>
  <tr>
    <td width="50%"><b>🌿 De imagen a vectores</b><br><code>scene</code> convierte una imagen en formas limpias y editables con muestras globales</td>
    <td width="50%"><b>🏭 Producción en serie</b><br>Un archivo por fila del CSV, el mismo cambio en toda una carpeta, colores de marca</td>
  </tr>
  <tr>
    <td width="50%"><b>🧰 Scripts completos</b><br>ExtendScript con biblioteca de ayudas y recetas listas cuando las herramientas no bastan</td>
    <td width="50%"><b>🛟 Seguro por diseño</b><br>No toca documentos que no se le pidió cambiar; limpia lo que deja una llamada fallida</td>
  </tr>
</table>

**[Todas las funciones →](docs/i18n/es/features.md)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="docs/assets/readme/speed-light.svg" width="100%">
</picture>

<p align="center"><sub>Mismos trabajos, agentes Claude nuevos, 2026-11-22. <a href="docs/i18n/es/features.md#why">Las cifras</a> · <a href="docs/research/benchmarks.md">todas las ejecuciones y salvedades</a></sub></p>

<a id="quick-start"></a>
## Inicio rápido

**Necesitas:** macOS o Windows 11, Adobe Illustrator 2025 o posterior en ejecución; Node.js 22.15 o posterior para todo salvo Claude Desktop.

**Claude Code — plugin (recomendado):** el servidor MCP, una skill de Illustrator y los comandos `/ai-preview` y
`/ai-preflight`.

```
/plugin install chandelier --marketplace acidka/chandelier
```

**Claude Desktop:** descarga `chandelier-<version>.mcpb` de las [releases](https://github.com/acidka/chandelier/releases)
y ábrelo (o **Settings → Extensions → Install extension**). Trae sus dependencias y funciona con el Node integrado de
Claude Desktop.

**Cursor y VS Code — con un clic:** [![Install in Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=chandelier&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsImNoYW5kZWxpZXItbWNwIl19) [![Install in VS Code](https://img.shields.io/badge/Install%20in-VS%20Code-0098FF)](https://vscode.dev/redirect/mcp/install?name=chandelier&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22chandelier-mcp%22%5D%7D)

**Cualquier cliente MCP — solo el servidor:**

```json
{ "mcpServers": { "chandelier": { "command": "npx", "args": ["-y", "chandelier-mcp"] } } }
```

En Windows usa `"command": "cmd", "args": ["/c", "npx", "-y", "chandelier-mcp"]`: Windows solo tiene `npx.cmd`. El
plugin y el paquete de Claude Desktop ya lo resuelven.

**Comprueba que funciona** (con Illustrator abierto): `npx -y chandelier-mcp try` crea en pocos segundos una
pequeña tarjeta de prueba en un documento nuevo y lo deja abierto (`--launch` abre Illustrator antes).

**[Guía de instalación](docs/setup.md)** (en inglés): permisos, Windows, Codex y otros agentes, la skill de Illustrator, lista de herramientas reducida, registros, solución de problemas, compilar desde el código.

<a id="what-you-can-ask"></a>
## Qué puedes pedir

> Recrea el póster de `poster.png` como un documento CMYK A3 editable con 3 mm de sangrado, con muestras globales y
> estilos de párrafo, y exporta un PDF/X-4.

> Haz un calendario de pared 2027: 12 páginas A4 apaisadas, la semana empieza el lunes, números de semana ISO, fines de
> semana en rojo.

> Revisa el documento abierto para imprenta, corrige todos los errores y dime qué cambiaste.

> Haz un certificado por cada fila de `attendees.csv` y exporta un PDF por persona con su nombre.

<a id="chandelier-panel"></a>
## Panel de Chandelier

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/panel-dark.png">
  <img alt="El panel de Chandelier en Illustrator, tres pestañas: el chat con el agente, las conversaciones anteriores y el estado de la conexión" src="docs/assets/readme/panel-light.png" width="100%">
</picture>

Habla con el agente sin salir de Illustrator. Selecciona algo, escribe «ponlo en rojo» y cambia exactamente eso. Adjunta capturas, lleva una conversación por documento y trabaja con Claude Code, Codex o tu propio agente, en nueve idiomas. macOS, y Windows con Illustrator x64.

**[Cómo instalarlo y qué puede hacer →](docs/i18n/es/panel.md)**

<a id="tools"></a>
## Herramientas

**36 herramientas** (37 con el panel), de `create_text` a `preflight`; cada herramienta que cambia un documento puede ser también un paso de `batch`.

[La lista por grupos](docs/i18n/es/features.md#tools) · [API reference con ejemplos](docs/api/README.md) · [Agent guide](docs/agent-guide.md)

<a id="how-it-works"></a>
## Cómo funciona

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/how-it-works-dark.svg">
  <img alt="How a call travels: AI agent ⇄ MCP ⇄ Chandelier server (Node.js) ⇄ bridge (macOS JXA, Windows COM or the panel's socket) ⇄ Adobe Illustrator with the AIA runtime; previews, differences and preflight results go back to the agent" src="docs/assets/readme/how-it-works-light.svg" width="100%">
</picture>

Cada llamada se convierte en un Apple event (macOS) o una llamada COM (Windows) que ejecuta un comando del runtime; el
runtime se recarga solo cuando Illustrator se reinicia. En modo panel los mismos comandos pasan por el panel (~1,6 ms
por llamada), y el panel envía al servidor lo que seleccionas y escribes. Arquitectura y decisiones: [plan](docs/plan.md).

<a id="status"></a>
## Estado

**0.13.0** (2027-01-01) para macOS y Windows: npm, MCP Registry, plugins de Claude Code y Cursor, paquete de Claude Desktop.

[Novedades](CHANGELOG.md) · [Hoja de ruta](docs/roadmap.md) · [Toda la documentación](docs/README.md) · [Cómo contribuir](CONTRIBUTING.md) (en inglés)

<a id="support"></a>
## Apoyo

Chandelier es gratuito y de código abierto, hecho en tiempo libre. Si te ahorra tiempo en Illustrator, puedes
invitarme a un café en Ko-fi:

<a href="https://ko-fi.com/acidka"><img alt="Support me on Ko-fi" src="https://storage.ko-fi.com/cdn/kofi3.png?v=6" height="40"></a>

Gracias a [ChiayenGu](https://github.com/ChiayenGu) por el nuevo diseño del panel, las conversaciones, las imágenes adjuntas y el puente a Codex ([#1](https://github.com/acidka/chandelier/pull/1), [#4](https://github.com/acidka/chandelier/pull/4)), y a [cbnwtzvgf4-oss](https://github.com/cbnwtzvgf4-oss) por los informes desde un flujo de producción ([#2](https://github.com/acidka/chandelier/issues/2), [#3](https://github.com/acidka/chandelier/issues/3), [#5](https://github.com/acidka/chandelier/issues/5)).

<a id="licence"></a>
## Licencia

Código: [MIT](LICENSE). El logotipo y las imágenes de cabecera no están cubiertos por la licencia MIT: ver
[brand](docs/brand.md#licence). Adobe e Illustrator son marcas de Adobe Inc.; este proyecto no está afiliado ni
respaldado por Adobe.
