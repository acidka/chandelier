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
  <a href="README.md">English</a> · <a href="README.uk.md">Українська</a> · <a href="README.zh-CN.md">简体中文</a> · <b>日本語</b> · <a href="README.ko.md">한국어</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a>
</p>

<p align="center">
  <a href="#quick-start"><b>クイックスタート</b></a> ·
  <a href="#features"><b>機能</b></a> ·
  <a href="#what-you-can-ask"><b>頼めること</b></a> ·
  <a href="#chandelier-panel"><b>Chandelier パネル</b></a> ·
  <a href="#how-it-works"><b>仕組み</b></a> ·
  <a href="#status"><b>ステータス</b></a>
</p>

> 英語版 [README](README.md) の翻訳です。内容が異なる場合は英語版が正です。プロジェクトのドキュメントは英語です。

**Chandelier** は、AI エージェント（Claude Code、Claude Desktop、Cursor、Codex…）に **Adobe Illustrator** で使える手と目を与える
[MCP](https://modelcontextprotocol.io) サーバーです。印刷入稿できるドキュメントを作り、編集し、結果を見て、直し、書き出します。
常時接続が 1 本あるので、1 回の呼び出しは**約 330 ms ではなく約 5 ms**、1 ページ全体が **1 回の呼び出し**で済みます。

<p align="center">
  <img alt="デモ：Claude が Chandelier 経由で Illustrator に 12 ページの 2027 年壁掛けカレンダーを作成し、確認してタイトルの色を直し、PDF/X-4 を書き出す" src="docs/assets/readme/demo-calendar.gif" width="100%">
</p>

> *Chandelier* はウクライナ語で *люстра*（シャンデリア）。ウクライナのデザイナーは Illustrator を「люстра」と呼びます。

<a id="features"></a>
## 機能

<table>
  <tr>
    <td width="50%"><b>⚡ 速い</b><br>1 回約 5 ms、1 つの <code>batch</code> で最大 1 000 ステップ</td>
    <td width="50%"><b>👀 自分の仕事を見る</b><br>ページをレンダリングし、参照画像と比べ、違いをすべて一覧に</td>
  </tr>
  <tr>
    <td width="50%"><b>🖨️ 印刷入稿対応</b><br>CMYK、正しい裁ち落とし、特色、トラッピング、PDF/X-4、念入りな <code>preflight</code></td>
    <td width="50%"><b>📐 34 種類の印刷物</b><br>名刺、冊子、折り加工、バナー、ダイカットステッカーを 1 回の呼び出しで正しく設定</td>
  </tr>
  <tr>
    <td width="50%"><b>🌿 画像をベクターに</b><br><code>scene</code> が画像を、グローバルスウォッチ付きのきれいな編集可能図形に</td>
    <td width="50%"><b>🏭 量産</b><br>CSV の 1 行ごとに 1 ファイル、フォルダー全体に同じ編集、色はブランドパレットに統一</td>
  </tr>
  <tr>
    <td width="50%"><b>🧰 フルスクリプト</b><br>ツールで足りないときは、ヘルパーと既製レシピ付きの ExtendScript</td>
    <td width="50%"><b>🛟 安全な設計</b><br>変更を頼まれていないドキュメントには触れず、失敗した呼び出しの後始末もする</td>
  </tr>
</table>

**[すべての機能 →](docs/i18n/ja/features.md)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="docs/assets/readme/speed-light.svg" width="100%">
</picture>

<p align="center"><sub>同じ作業、新しい Claude エージェント、2026-11-22。<a href="docs/i18n/ja/features.md#why">数値</a> · <a href="docs/research/benchmarks.md">全実行結果と注意点</a></sub></p>

<a id="quick-start"></a>
## クイックスタート

**必要なもの：** macOS または Windows 11、起動中の Adobe Illustrator 2025 以降。Claude Desktop 以外では Node.js 22.15 以降。

**Claude Code — プラグイン（推奨）：** MCP サーバー、Illustrator スキル、`/ai-preview` と `/ai-preflight` コマンド。

```
/plugin install chandelier --marketplace acidka/chandelier
```

**Claude Desktop：** [リリース](https://github.com/acidka/chandelier/releases)から `chandelier-<version>.mcpb` を
ダウンロードして開きます（または **Settings → Extensions → Install extension**）。依存関係は同梱され、Claude Desktop
内蔵の Node で動きます。

**Cursor と VS Code — ワンクリック：** [![Install in Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=chandelier&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsImNoYW5kZWxpZXItbWNwIl19) [![Install in VS Code](https://img.shields.io/badge/Install%20in-VS%20Code-0098FF)](https://vscode.dev/redirect/mcp/install?name=chandelier&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22chandelier-mcp%22%5D%7D)

**任意の MCP クライアント — サーバーのみ：**

```json
{ "mcpServers": { "chandelier": { "command": "npx", "args": ["-y", "chandelier-mcp"] } } }
```

Windows では `"command": "cmd", "args": ["/c", "npx", "-y", "chandelier-mcp"]` を使ってください（Windows には
`npx.cmd` しかありません）。プラグインと Claude Desktop 用バンドルは自動で対応します。

**動作確認**（Illustrator を起動した状態で）：`npx -y chandelier-mcp try` が数秒で新しい文書に小さなテストカードを作り、
開いたままにします（`--launch` で先に Illustrator を起動）。

**[セットアップガイド](docs/setup.md)**（英語）：権限、Windows、Codex などのエージェント、Illustrator スキル、ツール一覧の縮小、ログ、トラブルシューティング、ソースからのビルド。

<a id="what-you-can-ask"></a>
## 頼めること

> `poster.png` のポスターを、裁ち落とし 3 mm の編集可能な CMYK A3 ドキュメントとして、グローバルスウォッチと
> 段落スタイルを使って再現し、PDF/X-4 で書き出して。

> 2027 年の壁掛けカレンダーを作って：A4 横 12 ページ、月曜始まり、ISO 週番号、週末は赤。

> 開いているドキュメントをプリフライトして、エラーをすべて直し、何を変えたか教えて。

> `attendees.csv` の各行に修了証を作り、1 人 1 つ、名前を付けた PDF で書き出して。

<a id="chandelier-panel"></a>
## Chandelier パネル

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/panel-dark.png">
  <img alt="Illustrator の Chandelier パネル。3 つのタブ：エージェントとのチャット、以前の会話、接続の状態" src="docs/assets/readme/panel-light.png" width="100%">
</picture>

Illustrator を離れずにエージェントとチャットできます。何かを選んで「これを赤に」と書けば、それだけを変えます。スクリーンショットを添付し、ドキュメントごとに会話を分け、Claude Code、Codex、自作のエージェントと 9 言語で使えます。macOS 対応。Windows では x64 版の Illustrator が必要です。

**[インストール方法とできること →](docs/i18n/ja/panel.md)**

<a id="tools"></a>
## ツール

**36 ツール**（パネル使用時は 37）、`create_text` から `preflight` まで。ドキュメントを変更するツールはすべて `batch` のステップにもできます。

[グループ別の一覧](docs/i18n/ja/features.md#tools) · [API reference（例つき）](docs/api/README.md) · [Agent guide](docs/agent-guide.md)

<a id="how-it-works"></a>
## 仕組み

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/how-it-works-dark.svg">
  <img alt="How a call travels: AI agent ⇄ MCP ⇄ Chandelier server (Node.js) ⇄ bridge (macOS JXA, Windows COM or the panel's socket) ⇄ Adobe Illustrator with the AIA runtime; previews, differences and preflight results go back to the agent" src="docs/assets/readme/how-it-works-light.svg" width="100%">
</picture>

ツールの呼び出しは 1 つの Apple event（macOS）または COM 呼び出し（Windows）になり、ランタイムのコマンドを 1 つ実行
します。Illustrator の再起動後、ランタイムは自動で読み込み直されます。パネルモードでは同じコマンドがパネル経由で届き
（1 回約 1.6 ms）、パネルはあなたの選択と入力をサーバーに送ります。アーキテクチャと設計判断：[plan](docs/plan.md)。

<a id="status"></a>
## ステータス

**0.13.1**（2027-01-02）、macOS と Windows：npm、MCP Registry、Claude Code と Cursor のプラグイン、Claude Desktop バンドル。

[新機能](CHANGELOG.md) · [ロードマップ](docs/roadmap.md) · [全ドキュメント](docs/README.md) · [コントリビュート](CONTRIBUTING.md) (英語)

<a id="support"></a>
## サポート

Chandelier は無料のオープンソースで、空き時間に開発しています。Illustrator での時間の節約に役立ったら、Ko-fi で
コーヒーをおごってください：

<a href="https://ko-fi.com/acidka"><img alt="Support me on Ko-fi" src="https://storage.ko-fi.com/cdn/kofi3.png?v=6" height="40"></a>

パネルの新デザイン、会話、画像の添付、Codex ブリッジ（[#1](https://github.com/acidka/chandelier/pull/1)、[#4](https://github.com/acidka/chandelier/pull/4)）の [ChiayenGu](https://github.com/ChiayenGu) と、本番パイプラインからの実地レポート（[#2](https://github.com/acidka/chandelier/issues/2)、[#3](https://github.com/acidka/chandelier/issues/3)、[#5](https://github.com/acidka/chandelier/issues/5)）の [cbnwtzvgf4-oss](https://github.com/cbnwtzvgf4-oss) に感謝します。

<a id="licence"></a>
## ライセンス

コード：[MIT](LICENSE)。ロゴとヒーロー画像は MIT ライセンスの対象外です：[brand](docs/brand.md#licence) を参照。
Adobe および Illustrator は Adobe Inc. の商標です。本プロジェクトは Adobe と提携しておらず、承認も受けていません。
