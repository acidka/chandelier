# Chandelier パネル

[← README](../../../README.ja.md) · [英語版](../../panel.md)

Illustrator 内のパネルで、あなたとエージェントが同じドキュメントを並んで扱えます。macOS 対応。Windows では x64 版の
Illustrator が必要です。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/panel-dark.png">
  <img alt="Illustrator の Chandelier パネル。3 つのタブ：エージェントとのチャット、以前の会話、接続の状態" src="../../assets/readme/panel-light.png" width="100%">
</picture>

- **チャット** — Illustrator からエージェントに書けます。何かを選択中なら「これを赤に」はその選択を指し、エージェントは
  メッセージとともにオブジェクト ID を受け取り、それだけを変更します。返答はパネルに表示されます。
- **画像の添付** — 画像ボタンでファイルを選ぶか、入力欄にスクリーンショットを貼り付けます。送信前にプレビューでき、送信した画像は会話履歴に残ります。
- **Codex** — Codex CLI をインストールし、パネルの「状態」タブで Codex を選択すると、ローカルブリッジが起動します。パネルから送ると、現在の選択と添付画像を渡して Codex が実行されます。[設定手順](../../panel-plan.md#codex-bridge)。
- **その他のエージェント** — どの MCP クライアントでも `events` ツールのループでパネルのメッセージに応答できます（JavaScript と Python の例あり）。[独自のパネルブリッジ](../../panel-bridge.md)。
- **会話 / 言語** — `+` で別の会話を始め、**会話** で以前の会話を再開できます。パネルはこの README と同じ 9 言語に対応し、既定は Illustrator の言語です（**状態** で変更）。
- **イベント** — エージェントは選択内容、前面のドキュメント、保存のタイミングを把握し、あなたを待つこともできます。
- **起こす** — Claude Code の [channels](https://code.claude.com/docs/en/channels) を使うと、パネルのメッセージで
  待機中のセッションが起動します。

**[インストールと設定](../../panel.md#set-up)** (英語).
