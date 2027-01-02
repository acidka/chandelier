# Chandelier-Panel

[← README](../../../README.de.md) · [Englische Fassung](../../panel.md)

Ein Panel in Illustrator, damit du und der Agent Seite an Seite am selben Dokument arbeitet. macOS; unter Windows
braucht es Illustrator x64.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/panel-dark.png">
  <img alt="Das Chandelier-Panel in Illustrator, drei Tabs: der Chat mit dem Agenten, frühere Unterhaltungen und der Verbindungsstatus" src="../../assets/readme/panel-light.png" width="100%">
</picture>

- **Chat** — schreib dem Agenten aus Illustrator. Ist etwas ausgewählt, meint «mach das rot» die Auswahl: Der Agent
  bekommt die Objekt-IDs mit deiner Nachricht und ändert genau diese. Er antwortet im Panel.
- **Bildanhänge** — klicke auf die Bildschaltfläche oder füge einen Screenshot ins Nachrichtenfeld ein. Du kannst das Bild vor dem Senden ansehen und im Chatverlauf wiederfinden.
- **Codex** — installiere die Codex CLI und wähle Codex im Status-Tab des Panels, um die lokale Bridge zu starten. Jede Panel-Nachricht startet einen Codex-Lauf mit der aktuellen Auswahl und dem angehängten Bild. [Einrichtung](../../panel-plan.md#codex-bridge).
- **Andere Agenten** — jeder MCP-Client kann Panel-Nachrichten mit einer Schleife über das Tool `events` beantworten; Beispiele in JavaScript und Python. [Eigene Panel-Bridge](../../panel-bridge.md).
- **Unterhaltungen / Sprache** — mit `+` beginnst du einen neuen Chat; unter **Verlauf** setzt du einen früheren fort. Das Panel spricht die neun Sprachen dieses README: standardmäßig die von Illustrator, änderbar unter **Status**.
- **Ereignisse** — der Agent sieht, was du auswählst, welches Dokument vorne ist und wann du speicherst, und kann auf
  dich warten.
- **Aufwecken** — mit den [Channels](https://code.claude.com/docs/en/channels) von Claude Code weckt eine Nachricht im
  Panel eine ruhende Sitzung.

**[Installation und Einrichtung](../../panel.md#set-up)** (Englisch).
