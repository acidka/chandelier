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
  <a href="README.md">English</a> · <b>Українська</b> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a>
</p>

<p align="center">
  <a href="#quick-start"><b>Швидкий старт</b></a> ·
  <a href="#features"><b>Можливості</b></a> ·
  <a href="#what-you-can-ask"><b>Що можна попросити</b></a> ·
  <a href="#chandelier-panel"><b>Панель Chandelier</b></a> ·
  <a href="#how-it-works"><b>Як це працює</b></a> ·
  <a href="#status"><b>Статус</b></a>
</p>

> Переклад англійського [README](README.md); якщо щось розходиться, правильна англійська версія. Документація
> проєкту — англійською.

**Chandelier** — це [MCP](https://modelcontextprotocol.io)-сервер, що дає ШІ-агентам (Claude Code, Claude Desktop, Cursor, Codex…)
руки й очі в **Adobe Illustrator**. Вони створюють готові до друку документи, редагують їх, дивляться на результат,
виправляють і експортують. Завдяки одному постійному з'єднанню виклик коштує **~5 мс замість ~330 мс**, а ціла сторінка —
це **один виклик**.

<p align="center">
  <img alt="Демо: Claude будує 12-сторінковий настінний календар на 2027 рік в Illustrator через Chandelier, перевіряє його, виправляє кольори заголовків і експортує PDF/X-4" src="docs/assets/readme/demo-calendar.gif" width="100%">
</p>

> *Chandelier* українською — *люстра*, а «люстра» — так українські дизайнери називають Illustrator.

<a id="features"></a>
## Можливості

<table>
  <tr>
    <td width="50%"><b>⚡ Швидко</b><br>~5 мс на виклик, до 1 000 кроків в одному <code>batch</code></td>
    <td width="50%"><b>👀 Дивиться на свою роботу</b><br>Рендерить сторінку, порівнює з еталоном і перелічує кожну відмінність</td>
  </tr>
  <tr>
    <td width="50%"><b>🖨️ Готово до друку</b><br>CMYK, справжній виліт, плашкові кольори, треппінг, PDF/X-4 і ретельний <code>preflight</code></td>
    <td width="50%"><b>📐 34 друковані вироби</b><br>Візитки, буклети, згини, банери, висічні наліпки: правильно налаштовані одним викликом</td>
  </tr>
  <tr>
    <td width="50%"><b>🌿 Зображення у вектор</b><br><code>scene</code> перетворює картинку на чисті редаговані форми з глобальними зразками</td>
    <td width="50%"><b>🏭 Тиражні задачі</b><br>Файл на кожен рядок CSV, та сама правка для цілої теки, кольори за палітрою бренду</td>
  </tr>
  <tr>
    <td width="50%"><b>🧰 Повноцінні скрипти</b><br>ExtendScript із бібліотекою помічників і готовими рецептами, коли інструментів замало</td>
    <td width="50%"><b>🛟 Безпечно</b><br>Не чіпає документи, які не просили змінити; прибирає після невдалих викликів</td>
  </tr>
</table>

**[Усі можливості →](docs/i18n/uk/features.md)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="docs/assets/readme/speed-light.svg" width="100%">
</picture>

<p align="center"><sub>Однакові завдання, нові агенти Claude, 2026-11-22. <a href="docs/i18n/uk/features.md#why">Числа</a> · <a href="docs/research/benchmarks.md">усі прогони й застереження</a></sub></p>

<a id="quick-start"></a>
## Швидкий старт

**Потрібно:** macOS або Windows 11, запущений Adobe Illustrator 2025 чи новіший; Node.js 22.15 чи новіший для всього, крім Claude Desktop.

**Claude Code — плагін (рекомендовано):** MCP-сервер, навичка для Illustrator і команди `/ai-preview` та `/ai-preflight`.

```
/plugin install chandelier --marketplace acidka/chandelier
```

**Claude Desktop:** завантажте `chandelier-<version>.mcpb` з [релізів](https://github.com/acidka/chandelier/releases)
і відкрийте його (або **Settings → Extensions → Install extension**). Він має всі залежності й працює на вбудованому
Node у Claude Desktop.

**Cursor і VS Code — одним кліком:** [![Install in Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=chandelier&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsImNoYW5kZWxpZXItbWNwIl19) [![Install in VS Code](https://img.shields.io/badge/Install%20in-VS%20Code-0098FF)](https://vscode.dev/redirect/mcp/install?name=chandelier&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22chandelier-mcp%22%5D%7D)

**Будь-який MCP-клієнт — лише сервер:**

```json
{ "mcpServers": { "chandelier": { "command": "npx", "args": ["-y", "chandelier-mcp"] } } }
```

У Windows використовуйте `"command": "cmd", "args": ["/c", "npx", "-y", "chandelier-mcp"]`: у Windows є лише
`npx.cmd`. Плагін і пакет для Claude Desktop враховують це самі.

**Перевірте, що все працює** (Illustrator відкритий): `npx -y chandelier-mcp try` за кілька секунд робить невелику
тестову картку в новому документі й лишає його відкритим (`--launch` спершу запускає Illustrator).

**[Посібник із налаштування](docs/setup.md)** (англійською): дозволи, Windows, Codex та інші агенти, навичка для Illustrator, менший список інструментів, журнали, розв’язання проблем, збірка з вихідного коду.

<a id="what-you-can-ask"></a>
## Що можна попросити

> Відтвори постер із `poster.png` як редагований CMYK-документ A3 з вильотом 3 мм, із глобальними зразками й стилями
> абзаців, і експортуй PDF/X-4.

> Зроби настінний календар на 2027 рік: 12 альбомних сторінок A4, тиждень з понеділка, номери тижнів ISO, вихідні червоним.

> Перевір відкритий документ перед друком, виправ усі помилки й скажи, що змінив.

> Зроби сертифікат для кожного рядка `attendees.csv` і експортуй по PDF на людину з її ім'ям у назві.

<a id="chandelier-panel"></a>
## Панель Chandelier

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/panel-dark.png">
  <img alt="Панель Chandelier в Illustrator, три вкладки: чат з агентом, попередні розмови та стан з’єднання" src="docs/assets/readme/panel-light.png" width="100%">
</picture>

Спілкуйтеся з агентом, не виходячи з Illustrator. Виділіть щось, напишіть «зроби це червоним», і він змінить саме це. Додавайте знімки екрана, ведіть окрему розмову для кожного документа, працюйте з Claude Code, Codex чи власним агентом — дев’ятьма мовами. macOS, а також Windows з x64 Illustrator.

**[Як встановити і що вона вміє →](docs/i18n/uk/panel.md)**

<a id="tools"></a>
## Інструменти

**36 інструментів** (37 з панеллю), від `create_text` до `preflight`; кожен інструмент, що змінює документ, може бути кроком у `batch`.

[Список за групами](docs/i18n/uk/features.md#tools) · [API reference з прикладами](docs/api/README.md) · [Agent guide](docs/agent-guide.md)

<a id="how-it-works"></a>
## Як це працює

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/how-it-works-dark.svg">
  <img alt="How a call travels: AI agent ⇄ MCP ⇄ Chandelier server (Node.js) ⇄ bridge (macOS JXA, Windows COM or the panel's socket) ⇄ Adobe Illustrator with the AIA runtime; previews, differences and preflight results go back to the agent" src="docs/assets/readme/how-it-works-light.svg" width="100%">
</picture>

Кожен виклик інструмента стає одною Apple event (macOS) чи COM-викликом (Windows), що виконує одну команду середовища;
середовище перезавантажується саме після перезапуску Illustrator. У режимі панелі ті самі команди йдуть через панель
(~1,6 мс на виклик), а панель передає серверу те, що ви виділяєте й пишете. Архітектура й рішення: [plan](docs/plan.md).

<a id="status"></a>
## Статус

**0.13.1** (2027-01-02) для macOS і Windows: npm, MCP Registry, плагіни для Claude Code і Cursor, пакет Claude Desktop.

[Що нового](CHANGELOG.md) · [Плани](docs/roadmap.md) · [Уся документація](docs/README.md) · [Як долучитися](CONTRIBUTING.md) (англійською)

<a id="support"></a>
## Підтримка

Chandelier безкоштовний і відкритий, зроблений у вільний час. Якщо він заощаджує вам час в Illustrator, можна
пригостити мене кавою на Ko-fi:

<a href="https://ko-fi.com/acidka"><img alt="Support me on Ko-fi" src="https://storage.ko-fi.com/cdn/kofi3.png?v=6" height="40"></a>

Дякуємо [ChiayenGu](https://github.com/ChiayenGu) за новий вигляд панелі, розмови, вкладені зображення й міст до Codex ([#1](https://github.com/acidka/chandelier/pull/1), [#4](https://github.com/acidka/chandelier/pull/4)) та [cbnwtzvgf4-oss](https://github.com/cbnwtzvgf4-oss) за звіти з виробничого пайплайну ([#2](https://github.com/acidka/chandelier/issues/2), [#3](https://github.com/acidka/chandelier/issues/3), [#5](https://github.com/acidka/chandelier/issues/5)).

<a id="licence"></a>
## Ліцензія

Код: [MIT](LICENSE). Логотип і hero-зображення не підпадають під MIT: див. [brand](docs/brand.md#licence).
Adobe та Illustrator — торговельні марки Adobe Inc.; проєкт не пов'язаний з Adobe і не схвалений нею.
